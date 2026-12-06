import {
  AccessCondition,
  Clinic,
  DailyProjectionPoint,
  DispatchStatus,
  InventoryForecast,
  MedicineInventoryItem,
  ResupplyOrder,
  RiskLevel,
  ScenarioParameters,
} from '../types/inventory.ts';
import { FORECAST_CONFIG } from '../config/constants.ts';

export const CLINICAL_SERVICE_LEVEL_Z = FORECAST_CONFIG.CLINICAL_SERVICE_LEVEL_Z;
export const TARGET_COVERAGE_DAYS = FORECAST_CONFIG.TARGET_COVERAGE_DAYS;

/** Extra lead-time penalty (days) based on physical clinic transport access. */
export const ACCESS_DELAY_PENALTY_DAYS: Readonly<Record<AccessCondition, number>> = {
  [AccessCondition.CLEAR]: 0,
  [AccessCondition.SEASONAL_DELAY]: 2,
  [AccessCondition.AIR_ONLY]: 3,
};

/** Priority weight for sorting highest clinical urgency first. */
export const RISK_PRIORITY: Readonly<Record<RiskLevel, number>> = {
  [RiskLevel.STOCKOUT]: 0,
  [RiskLevel.CRITICAL]: 1,
  [RiskLevel.WARNING]: 2,
  [RiskLevel.HEALTHY]: 3,
};

export interface NetworkSummaryMetrics {
  readonly totalTrackedSkus: number;
  readonly stockoutCount: number;
  readonly criticalCount: number;
  readonly warningCount: number;
  readonly healthyCount: number;
  readonly activeDispatchCount: number;
  readonly expiringSoonCount: number;
  readonly medianDaysOfStock: number;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Adds a whole number of calendar days to a UTC reference date and returns ISO YYYY-MM-DD. */
export function addDaysIso(referenceDate: Date, days: number): string {
  const safeDays = Number.isFinite(days) ? Math.max(0, Math.round(days)) : 0;
  const target = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate() + safeDays
    )
  );
  return target.toISOString().slice(0, 10);
}

/** Calculates whole days between referenceDate and an ISO YYYY-MM-DD date string. */
export function daysBetweenIso(referenceDate: Date, targetIsoDate: string): number {
  const parsed = Date.parse(`${targetIsoDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) {
    return 0;
  }
  const startUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  return Math.floor((parsed - startUtc) / MS_PER_DAY);
}

/** Computes Exponentially Weighted Moving Average (EWMA) daily burn rate. */
export function calculateEwmaBurnRate(history: readonly number[]): number {
  if (history.length === 0) {
    return 0;
  }

  let ewma = Math.max(0, history[0]);
  for (let i = 1; i < history.length; i += 1) {
    const sample = Math.max(0, history[i]);
    ewma = FORECAST_CONFIG.EWMA_ALPHA * sample + (1 - FORECAST_CONFIG.EWMA_ALPHA) * ewma;
  }

  return Math.round(ewma * 100) / 100;
}

/** Computes sample standard deviation of daily consumption to size safety stock. */
export function calculateDemandStdDev(history: readonly number[]): number {
  if (history.length < 2) {
    return 0;
  }

  const sanitized = history.map((v) => Math.max(0, v));
  const mean = sanitized.reduce((sum, val) => sum + val, 0) / sanitized.length;
  const variance =
    sanitized.reduce((sum, val) => sum + (val - mean) ** 2, 0) / (sanitized.length - 1);

  return Math.round(Math.sqrt(variance) * 100) / 100;
}

/** Computes effective delivery lead time incorporating clinic terrain and stress-test delays. */
export function calculateEffectiveLeadTime(
  clinic: Clinic,
  scenario: ScenarioParameters
): number {
  const accessPenalty = ACCESS_DELAY_PENALTY_DAYS[clinic.accessCondition];
  const extraDelay = Math.max(0, Math.min(30, Math.round(scenario.extraDelayDays)));
  return Math.max(1, clinic.baseLeadTimeDays + accessPenalty + extraDelay);
}

/** Computes recommended preventive replenishment quantity rounded to clean pack increments. */
export function calculateRecommendedOrderQty(
  currentStock: number,
  inTransitQuantity: number,
  adjustedDailyBurnRate: number,
  safetyStock: number
): number {
  const targetStock = Math.ceil(
    adjustedDailyBurnRate * FORECAST_CONFIG.TARGET_COVERAGE_DAYS + safetyStock
  );
  const netPosition = Math.max(0, currentStock) + Math.max(0, inTransitQuantity);
  const shortfall = Math.max(0, targetStock - netPosition);

  if (shortfall === 0) {
    return 0;
  }
  const pack = FORECAST_CONFIG.ORDER_PACK_INCREMENT;
  return Math.ceil(shortfall / pack) * pack;
}

/** Computes FEFO expiry waste risk units for lots nearing expiration. */
export function calculateExpiryWasteRisk(
  currentStock: number,
  adjustedDailyBurnRate: number,
  daysUntilExpiry: number
): number {
  if (daysUntilExpiry > FORECAST_CONFIG.EXPIRY_ALERT_THRESHOLD_DAYS) {
    return 0;
  }
  const expectedUsed =
    daysUntilExpiry > 0 ? Math.floor(adjustedDailyBurnRate * daysUntilExpiry) : 0;
  return Math.max(0, currentStock - expectedUsed);
}

/** Generates a forward daily stock projection curve including scheduled resupply arrivals. */
export function buildProjectionCurve(
  currentStock: number,
  dailyBurnRate: number,
  reorderPoint: number,
  safetyStock: number,
  pendingOrders: readonly ResupplyOrder[],
  referenceDate: Date,
  horizonDays: number = FORECAST_CONFIG.PROJECTION_HORIZON_DAYS
): readonly DailyProjectionPoint[] {
  const arrivalsByOffset = new Map<number, number>();
  for (const order of pendingOrders) {
    if (order.status === DispatchStatus.DELIVERED) {
      continue;
    }
    const offset = Math.max(1, daysBetweenIso(referenceDate, order.estimatedArrivalDate));
    if (offset <= horizonDays) {
      arrivalsByOffset.set(offset, (arrivalsByOffset.get(offset) ?? 0) + order.quantity);
    }
  }

  const points: DailyProjectionPoint[] = [];
  let runningStock = Math.max(0, currentStock);

  for (let day = 0; day <= horizonDays; day += 1) {
    if (day > 0) {
      const arriving = arrivalsByOffset.get(day) ?? 0;
      runningStock = Math.max(0, runningStock + arriving - dailyBurnRate);
    }

    points.push({
      dayOffset: day,
      dateIso: addDaysIso(referenceDate, day),
      projectedStock: Math.round(runningStock),
      reorderPoint,
      safetyStock,
    });
  }

  return points;
}

function classifyRisk(
  currentStock: number,
  daysOfStockRemaining: number | null,
  effectiveLeadTimeDays: number,
  reorderPoint: number,
  inTransitQuantity: number
): { readonly riskLevel: RiskLevel; readonly riskReason: string } {
  if (currentStock <= 0) {
    return {
      riskLevel: RiskLevel.STOCKOUT,
      riskReason:
        inTransitQuantity > 0
          ? `Zero units on shelf; ${inTransitQuantity} units currently in transit.`
          : 'Zero units on shelf with no active resupply order.',
    };
  }

  if (daysOfStockRemaining !== null && daysOfStockRemaining <= effectiveLeadTimeDays) {
    return {
      riskLevel: RiskLevel.CRITICAL,
      riskReason: `Depletes in ${daysOfStockRemaining.toFixed(1)}d, shorter than ${effectiveLeadTimeDays}d delivery lead time.`,
    };
  }

  const warningHorizon = effectiveLeadTimeDays + FORECAST_CONFIG.WARNING_BUFFER_DAYS;
  if (
    currentStock <= reorderPoint ||
    (daysOfStockRemaining !== null && daysOfStockRemaining <= warningHorizon)
  ) {
    return {
      riskLevel: RiskLevel.WARNING,
      riskReason: `Below reorder point (${reorderPoint} units); initiate replenishment now.`,
    };
  }

  return {
    riskLevel: RiskLevel.HEALTHY,
    riskReason: 'Stock exceeds reorder threshold and safety buffer.',
  };
}

/** Evaluates a single medicine inventory item against clinic constraints and scenario stress tests. */
export function forecastInventoryItem(
  item: MedicineInventoryItem,
  clinic: Clinic,
  activeOrders: readonly ResupplyOrder[],
  scenario: ScenarioParameters = { extraDelayDays: 0, demandSurgePercent: 0 },
  referenceDate: Date = new Date()
): InventoryForecast {
  const itemPendingOrders = activeOrders.filter(
    (order) => order.itemId === item.id && order.status !== DispatchStatus.DELIVERED
  );
  const inTransitQuantity = itemPendingOrders.reduce((sum, order) => sum + order.quantity, 0);

  const baseDailyBurnRate = calculateEwmaBurnRate(item.dailyDispenseHistory);
  const surgeFactor = 1 + Math.max(-50, Math.min(200, scenario.demandSurgePercent)) / 100;
  const adjustedDailyBurnRate = Math.round(baseDailyBurnRate * surgeFactor * 100) / 100;
  const demandStdDev = calculateDemandStdDev(item.dailyDispenseHistory);
  const effectiveLeadTimeDays = calculateEffectiveLeadTime(clinic, scenario);

  const safetyStock = Math.ceil(
    FORECAST_CONFIG.CLINICAL_SERVICE_LEVEL_Z *
      demandStdDev *
      surgeFactor *
      Math.sqrt(effectiveLeadTimeDays)
  );
  const reorderPoint = Math.ceil(adjustedDailyBurnRate * effectiveLeadTimeDays + safetyStock);

  const daysOfStockRemaining =
    adjustedDailyBurnRate > 0
      ? Math.round((Math.max(0, item.currentStock) / adjustedDailyBurnRate) * 10) / 10
      : null;

  const projectedStockoutDate =
    daysOfStockRemaining !== null
      ? addDaysIso(referenceDate, Math.floor(daysOfStockRemaining))
      : null;

  const recommendedOrderQty = calculateRecommendedOrderQty(
    item.currentStock,
    inTransitQuantity,
    adjustedDailyBurnRate,
    safetyStock
  );

  const daysUntilExpiry = daysBetweenIso(referenceDate, item.expiryDate);
  const expiryWasteRiskUnits = calculateExpiryWasteRisk(
    item.currentStock,
    adjustedDailyBurnRate,
    daysUntilExpiry
  );

  const { riskLevel, riskReason } = classifyRisk(
    item.currentStock,
    daysOfStockRemaining,
    effectiveLeadTimeDays,
    reorderPoint,
    inTransitQuantity
  );

  const projectionCurve = buildProjectionCurve(
    item.currentStock,
    adjustedDailyBurnRate,
    reorderPoint,
    safetyStock,
    itemPendingOrders,
    referenceDate
  );

  return {
    item,
    clinic,
    baseDailyBurnRate,
    adjustedDailyBurnRate,
    demandStdDev,
    effectiveLeadTimeDays,
    safetyStock,
    reorderPoint,
    daysOfStockRemaining,
    projectedStockoutDate,
    inTransitQuantity,
    recommendedOrderQty,
    daysUntilExpiry,
    expiryWasteRiskUnits,
    riskLevel,
    riskReason,
    projectionCurve,
  };
}

function calculateMedian(sortedNumbers: readonly number[]): number {
  if (sortedNumbers.length === 0) {
    return 0;
  }
  const mid = Math.floor(sortedNumbers.length / 2);
  if (sortedNumbers.length % 2 === 1) {
    return sortedNumbers[mid];
  }
  return Math.round(((sortedNumbers[mid - 1] + sortedNumbers[mid]) / 2) * 10) / 10;
}

/** Computes aggregate supply-chain health metrics across all forecasted SKUs in a single pass. */
export function summarizeNetworkHealth(
  forecasts: readonly InventoryForecast[],
  orders: readonly ResupplyOrder[]
): NetworkSummaryMetrics {
  const riskCounts: Record<RiskLevel, number> = {
    [RiskLevel.STOCKOUT]: 0,
    [RiskLevel.CRITICAL]: 0,
    [RiskLevel.WARNING]: 0,
    [RiskLevel.HEALTHY]: 0,
  };
  let expiringSoonCount = 0;
  const finiteDays: number[] = [];

  for (const forecast of forecasts) {
    riskCounts[forecast.riskLevel] += 1;
    if (forecast.daysUntilExpiry <= FORECAST_CONFIG.EXPIRY_ALERT_THRESHOLD_DAYS) {
      expiringSoonCount += 1;
    }
    if (forecast.daysOfStockRemaining !== null) {
      finiteDays.push(forecast.daysOfStockRemaining);
    }
  }

  finiteDays.sort((a, b) => a - b);
  const activeDispatchCount = orders.filter(
    (order) => order.status !== DispatchStatus.DELIVERED
  ).length;

  return {
    totalTrackedSkus: forecasts.length,
    stockoutCount: riskCounts[RiskLevel.STOCKOUT],
    criticalCount: riskCounts[RiskLevel.CRITICAL],
    warningCount: riskCounts[RiskLevel.WARNING],
    healthyCount: riskCounts[RiskLevel.HEALTHY],
    activeDispatchCount,
    expiringSoonCount,
    medianDaysOfStock: calculateMedian(finiteDays),
  };
}
