/**
 * Core domain types and enumerations for MedReach last-mile inventory tracking
 * and predictive stockout analytics.
 */

export enum RiskLevel {
  STOCKOUT = 'STOCKOUT',
  CRITICAL = 'CRITICAL',
  WARNING = 'WARNING',
  HEALTHY = 'HEALTHY',
}

export enum AccessCondition {
  CLEAR = 'CLEAR',
  SEASONAL_DELAY = 'SEASONAL_DELAY',
  AIR_ONLY = 'AIR_ONLY',
}

export enum DispatchStatus {
  REQUESTED = 'REQUESTED',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
}

export enum MedicineCategory {
  ANTIBIOTIC = 'Antibiotic',
  ANTIMALARIAL = 'Antimalarial',
  MATERNAL_CHILD = 'Maternal & Child',
  CHRONIC_CARE = 'Chronic Care',
  EMERGENCY = 'Emergency',
  REHYDRATION = 'Rehydration',
}

export enum TransactionType {
  DISPENSE = 'DISPENSE',
  RESTOCK = 'RESTOCK',
  DISPATCH_CREATED = 'DISPATCH_CREATED',
  DISPATCH_DELIVERED = 'DISPATCH_DELIVERED',
  ITEM_ADDED = 'ITEM_ADDED',
}

export enum ActiveView {
  OVERVIEW = 'OVERVIEW',
  INVENTORY = 'INVENTORY',
  DISPATCH = 'DISPATCH',
  AUDIT = 'AUDIT',
}

export interface Clinic {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly catchmentPopulation: number;
  readonly distanceKm: number;
  readonly baseLeadTimeDays: number;
  readonly accessCondition: AccessCondition;
  readonly coldChainCapable: boolean;
  readonly coordinatorName: string;
}

export interface MedicineInventoryItem {
  readonly id: string;
  readonly clinicId: string;
  readonly name: string;
  readonly genericCode: string;
  readonly category: MedicineCategory;
  readonly unit: string;
  readonly currentStock: number;
  readonly coldChainRequired: boolean;
  readonly lotNumber: string;
  readonly expiryDate: string; // ISO YYYY-MM-DD
  /** Ordered daily dispensed units over the last 14 days (oldest -> newest). */
  readonly dailyDispenseHistory: readonly number[];
  readonly lastUpdatedAt: string; // ISO timestamp
}

export interface ResupplyOrder {
  readonly id: string;
  readonly itemId: string;
  readonly clinicId: string;
  readonly medicineName: string;
  readonly unit: string;
  readonly quantity: number;
  readonly status: DispatchStatus;
  readonly createdAt: string;
  readonly estimatedArrivalDate: string;
  readonly deliveredAt?: string;
  readonly notes: string;
}

export interface AuditEntry {
  readonly id: string;
  readonly timestamp: string;
  readonly type: TransactionType;
  readonly clinicName: string;
  readonly medicineName: string;
  readonly quantityDelta: number;
  readonly notes: string;
}

export interface ScenarioParameters {
  /** Additional transport delay in days (e.g., monsoon washout or bridge closure). */
  readonly extraDelayDays: number;
  /** Percentage demand surge (e.g., 25 for +25% seasonal outbreak demand). */
  readonly demandSurgePercent: number;
}

export interface DailyProjectionPoint {
  readonly dayOffset: number;
  readonly dateIso: string;
  readonly projectedStock: number;
  readonly reorderPoint: number;
  readonly safetyStock: number;
}

export interface InventoryForecast {
  readonly item: MedicineInventoryItem;
  readonly clinic: Clinic;
  readonly baseDailyBurnRate: number;
  readonly adjustedDailyBurnRate: number;
  readonly demandStdDev: number;
  readonly effectiveLeadTimeDays: number;
  readonly safetyStock: number;
  readonly reorderPoint: number;
  readonly daysOfStockRemaining: number | null; // null when burn rate is 0
  readonly projectedStockoutDate: string | null;
  readonly inTransitQuantity: number;
  readonly recommendedOrderQty: number;
  readonly daysUntilExpiry: number;
  readonly expiryWasteRiskUnits: number;
  readonly riskLevel: RiskLevel;
  readonly riskReason: string;
  readonly projectionCurve: readonly DailyProjectionPoint[];
}

export interface PersistedInventoryState {
  readonly version: number;
  readonly clinics: readonly Clinic[];
  readonly items: readonly MedicineInventoryItem[];
  readonly orders: readonly ResupplyOrder[];
  readonly auditLog: readonly AuditEntry[];
}

export interface AddMedicinePayload {
  readonly clinicId: string;
  readonly name: string;
  readonly genericCode: string;
  readonly category: MedicineCategory;
  readonly unit: string;
  readonly currentStock: number;
  readonly avgDailyUsage: number;
  readonly lotNumber: string;
  readonly expiryDate: string;
  readonly coldChainRequired: boolean;
}
