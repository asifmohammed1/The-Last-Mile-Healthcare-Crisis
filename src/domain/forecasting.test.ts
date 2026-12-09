import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  calculateDemandStdDev,
  calculateEffectiveLeadTime,
  calculateEwmaBurnRate,
  forecastInventoryItem,
  summarizeNetworkHealth,
} from './forecasting.ts';
import {
  AccessCondition,
  type Clinic,
  DispatchStatus,
  MedicineCategory,
  type MedicineInventoryItem,
  type ResupplyOrder,
  RiskLevel,
} from '../types/inventory.ts';

const REFERENCE_DATE = new Date('2026-12-05T00:00:00Z');

const SAMPLE_CLINIC: Clinic = {
  id: 'clinic-test',
  name: 'Highland Test Outpost',
  region: 'North Ridge',
  catchmentPopulation: 10000,
  distanceKm: 120,
  baseLeadTimeDays: 5,
  accessCondition: AccessCondition.SEASONAL_DELAY,
  coldChainCapable: true,
  coordinatorName: 'Dr. Test',
};

const BASE_ITEM: MedicineInventoryItem = {
  id: 'item-1',
  clinicId: 'clinic-test',
  name: 'Amoxicillin 500mg',
  genericCode: 'WHO-J01CA04',
  category: MedicineCategory.ANTIBIOTIC,
  unit: 'packs',
  currentStock: 60,
  coldChainRequired: false,
  lotNumber: 'LOT-01',
  expiryDate: '2027-06-01',
  dailyDispenseHistory: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
  lastUpdatedAt: '2026-12-05T00:00:00Z',
};

describe('Predictive Stockout Forecasting Engine', () => {
  it('computes exact EWMA burn rate for constant and rising consumption', () => {
    assert.equal(calculateEwmaBurnRate([10, 10, 10, 10]), 10);
    assert.equal(calculateEwmaBurnRate([]), 0);

    // Rising demand should yield a higher EWMA than simple historical mean
    const rising = [10, 10, 10, 10, 20, 22, 24];
    const ewma = calculateEwmaBurnRate(rising);
    const simpleMean = rising.reduce((a, b) => a + b, 0) / rising.length;
    assert.ok(ewma > simpleMean, `Expected EWMA (${ewma}) > simple mean (${simpleMean})`);
  });

  it('computes sample standard deviation safely on edge cases', () => {
    assert.equal(calculateDemandStdDev([]), 0);
    assert.equal(calculateDemandStdDev([15]), 0);
    assert.equal(calculateDemandStdDev([10, 10, 10]), 0);
    assert.ok(calculateDemandStdDev([5, 15, 5, 15]) > 0);
  });

  it('incorporates clinic terrain access penalty and stress-test delay into lead time', () => {
    // Base 5 + Seasonal Delay 2 + Extra Delay 3 = 10 days
    const leadTime = calculateEffectiveLeadTime(SAMPLE_CLINIC, {
      extraDelayDays: 3,
      demandSurgePercent: 0,
    });
    assert.equal(leadTime, 10);
  });

  it('classifies STOCKOUT when current stock is zero', () => {
    const result = forecastInventoryItem(
      { ...BASE_ITEM, currentStock: 0 },
      SAMPLE_CLINIC,
      [],
      { extraDelayDays: 0, demandSurgePercent: 0 },
      REFERENCE_DATE
    );
    assert.equal(result.riskLevel, RiskLevel.STOCKOUT);
    assert.equal(result.daysOfStockRemaining, 0);
    assert.equal(result.projectedStockoutDate, '2026-12-05');
  });

  it('classifies CRITICAL when days remaining is less than effective lead time', () => {
    // Stock 60 / burn 10 = 6 days remaining; lead time = 5 + 2 = 7 days -> CRITICAL
    const result = forecastInventoryItem(
      BASE_ITEM,
      SAMPLE_CLINIC,
      [],
      { extraDelayDays: 0, demandSurgePercent: 0 },
      REFERENCE_DATE
    );
    assert.equal(result.riskLevel, RiskLevel.CRITICAL);
    assert.equal(result.daysOfStockRemaining, 6);
    assert.equal(result.projectedStockoutDate, addDaysIso(REFERENCE_DATE, 6));
    assert.ok(result.recommendedOrderQty >= 240);
  });

  it('applies outbreak demand surge and reflects in-transit arrivals on projection curve', () => {
    const pendingOrder: ResupplyOrder = {
      id: 'ord-1',
      itemId: BASE_ITEM.id,
      clinicId: SAMPLE_CLINIC.id,
      medicineName: BASE_ITEM.name,
      unit: BASE_ITEM.unit,
      quantity: 200,
      status: DispatchStatus.IN_TRANSIT,
      createdAt: '2026-12-03',
      estimatedArrivalDate: '2026-12-08', // Day +3
      notes: 'Air resupply',
    };

    const result = forecastInventoryItem(
      { ...BASE_ITEM, currentStock: 100 },
      SAMPLE_CLINIC,
      [pendingOrder],
      { extraDelayDays: 0, demandSurgePercent: 50 },
      REFERENCE_DATE
    );

    assert.equal(result.adjustedDailyBurnRate, 15);
    assert.equal(result.inTransitQuantity, 200);
    // Day 2: 100 - 30 = 70; Day 3: 70 + 200 - 15 = 255
    assert.equal(result.projectionCurve[2].projectedStock, 70);
    assert.equal(result.projectionCurve[3].projectedStock, 255);
  });

  it('detects FEFO expiry waste risk when stock exceeds usage before expiry', () => {
    const expiringSoon = {
      ...BASE_ITEM,
      currentStock: 500,
      expiryDate: addDaysIso(REFERENCE_DATE, 20), // 20d * 10/d = 200 used -> 300 wasted
    };
    const result = forecastInventoryItem(
      expiringSoon,
      SAMPLE_CLINIC,
      [],
      { extraDelayDays: 0, demandSurgePercent: 0 },
      REFERENCE_DATE
    );
    assert.equal(result.expiryWasteRiskUnits, 300);
  });

  it('summarizes network health metrics accurately across multiple SKUs', () => {
    const f1 = forecastInventoryItem(
      { ...BASE_ITEM, id: 'a', currentStock: 0 },
      SAMPLE_CLINIC,
      [],
      { extraDelayDays: 0, demandSurgePercent: 0 },
      REFERENCE_DATE
    );
    const f2 = forecastInventoryItem(
      { ...BASE_ITEM, id: 'b', currentStock: 400 },
      SAMPLE_CLINIC,
      [],
      { extraDelayDays: 0, demandSurgePercent: 0 },
      REFERENCE_DATE
    );

    const summary = summarizeNetworkHealth([f1, f2], []);
    assert.equal(summary.totalTrackedSkus, 2);
    assert.equal(summary.stockoutCount, 1);
    assert.equal(summary.healthyCount, 1);
    assert.equal(summary.medianDaysOfStock, 20);
  });
});
