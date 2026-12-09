import {
  AccessCondition,
  DispatchStatus,
  MedicineCategory,
  type PersistedInventoryState,
  TransactionType,
} from '../types/inventory.ts';
import { STORAGE_CONFIG } from '../config/constants.ts';
import { isValidIsoDate } from './validation.ts';

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_ACCESS_CONDITIONS = new Set<string>(Object.values(AccessCondition));
const VALID_CATEGORIES = new Set<string>(Object.values(MedicineCategory));
const VALID_DISPATCH_STATUSES = new Set<string>(Object.values(DispatchStatus));
const VALID_TRANSACTION_TYPES = new Set<string>(Object.values(TransactionType));

export const MAX_STORAGE_PAYLOAD_BYTES = STORAGE_CONFIG.MAX_PAYLOAD_BYTES;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.keys(value).every((key) => !FORBIDDEN_OBJECT_KEYS.has(key));
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function hasStringFields(record: Record<string, unknown>, keys: readonly string[]): boolean {
  return keys.every((key) => typeof record[key] === 'string');
}

function isValidClinicRecord(value: unknown): boolean {
  if (!isPlainObject(value)) {
    return false;
  }
  const stringsValid = hasStringFields(value, [
    'id',
    'name',
    'region',
    'accessCondition',
    'coordinatorName',
  ]);
  const numbersValid =
    isNonNegativeFiniteNumber(value.catchmentPopulation) &&
    isNonNegativeFiniteNumber(value.distanceKm) &&
    isNonNegativeFiniteNumber(value.baseLeadTimeDays);

  return (
    stringsValid &&
    numbersValid &&
    VALID_ACCESS_CONDITIONS.has(String(value.accessCondition)) &&
    typeof value.coldChainCapable === 'boolean'
  );
}

function isValidInventoryItemRecord(value: unknown): boolean {
  if (!isPlainObject(value)) {
    return false;
  }
  const stringsValid = hasStringFields(value, [
    'id',
    'clinicId',
    'name',
    'genericCode',
    'category',
    'unit',
    'lotNumber',
    'expiryDate',
    'lastUpdatedAt',
  ]);

  return (
    stringsValid &&
    VALID_CATEGORIES.has(String(value.category)) &&
    isNonNegativeFiniteNumber(value.currentStock) &&
    typeof value.coldChainRequired === 'boolean' &&
    isValidIsoDate(String(value.expiryDate)) &&
    Array.isArray(value.dailyDispenseHistory) &&
    value.dailyDispenseHistory.every(isNonNegativeFiniteNumber)
  );
}

function isValidResupplyOrderRecord(value: unknown): boolean {
  if (!isPlainObject(value)) {
    return false;
  }
  const stringsValid = hasStringFields(value, [
    'id',
    'itemId',
    'clinicId',
    'medicineName',
    'unit',
    'status',
    'createdAt',
    'estimatedArrivalDate',
    'notes',
  ]);
  const qtyValid =
    typeof value.quantity === 'number' && Number.isFinite(value.quantity) && value.quantity > 0;

  return stringsValid && qtyValid && VALID_DISPATCH_STATUSES.has(String(value.status));
}

function isValidAuditEntryRecord(value: unknown): boolean {
  if (!isPlainObject(value)) {
    return false;
  }
  const stringsValid = hasStringFields(value, [
    'id',
    'timestamp',
    'type',
    'clinicName',
    'medicineName',
    'notes',
  ]);
  const deltaValid = typeof value.quantityDelta === 'number' && Number.isFinite(value.quantityDelta);

  return stringsValid && deltaValid && VALID_TRANSACTION_TYPES.has(String(value.type));
}

/** Parses persisted JSON safely with payload size bounds and prototype-pollution filtering. */
export function safeParsePersistedJson(raw: string): unknown {
  if (raw.length > STORAGE_CONFIG.MAX_PAYLOAD_BYTES) {
    return null;
  }
  try {
    return JSON.parse(raw, (key, value: unknown) =>
      FORBIDDEN_OBJECT_KEYS.has(key) ? undefined : value
    );
  } catch {
    return null;
  }
}

function hasValidStateCollections(payload: Record<string, unknown>): boolean {
  const { clinics, items, orders, auditLog } = payload;
  const areArrays =
    Array.isArray(clinics) &&
    Array.isArray(items) &&
    Array.isArray(orders) &&
    Array.isArray(auditLog);
  if (!areArrays || clinics.length === 0) {
    return false;
  }
  return (
    clinics.every(isValidClinicRecord) &&
    items.every(isValidInventoryItemRecord) &&
    orders.every(isValidResupplyOrderRecord) &&
    auditLog.every(isValidAuditEntryRecord)
  );
}

/** Strict runtime type guard validating persisted state payloads before hydration. */
export function isValidPersistedState(payload: unknown): payload is PersistedInventoryState {
  if (!isPlainObject(payload) || payload.version !== STORAGE_CONFIG.SCHEMA_VERSION) {
    return false;
  }
  return hasValidStateCollections(payload);
}
