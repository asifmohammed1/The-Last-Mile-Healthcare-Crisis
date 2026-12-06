import {
  AccessCondition,
  DispatchStatus,
  MedicineCategory,
  PersistedInventoryState,
  TransactionType,
} from '../types/inventory.ts';
import { STORAGE_CONFIG, VALIDATION_LIMITS } from '../config/constants.ts';

const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/g;
const HTML_ANGLE_PATTERN = /[<>]/g;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const MAX_STORAGE_PAYLOAD_BYTES = STORAGE_CONFIG.MAX_PAYLOAD_BYTES;

const VALID_ACCESS_CONDITIONS = new Set<string>(Object.values(AccessCondition));
const VALID_CATEGORIES = new Set<string>(Object.values(MedicineCategory));
const VALID_DISPATCH_STATUSES = new Set<string>(Object.values(DispatchStatus));
const VALID_TRANSACTION_TYPES = new Set<string>(Object.values(TransactionType));

/** Runtime type guard for MedicineCategory enum values. */
export function isMedicineCategory(value: string): value is MedicineCategory {
  return VALID_CATEGORIES.has(value);
}

/** Runtime type guard for TransactionType enum values. */
export function isTransactionType(value: string): value is TransactionType {
  return VALID_TRANSACTION_TYPES.has(value);
}

/** Strips control characters and HTML angle brackets, trims, and enforces max length. */
export function sanitizeTextInput(raw: string, maxLength = 120): string {
  return raw
    .replace(CONTROL_CHAR_PATTERN, '')
    .replace(HTML_ANGLE_PATTERN, '')
    .trim()
    .slice(0, maxLength);
}

/** Parses and validates an integer within inclusive bounds, returning null on invalid input. */
export function parseBoundedInteger(
  raw: string | number,
  min: number,
  max: number
): number | null {
  const num = typeof raw === 'number' ? raw : Number(raw.trim());
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < min || num > max) {
    return null;
  }
  return num;
}

/** Validates that a string is a genuine calendar date in ISO YYYY-MM-DD format. */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/** Escapes a CSV cell and neutralizes spreadsheet formula injection (OWASP mitigation). */
export function escapeCsvCell(value: string | number | boolean): string {
  let str = String(value).replace(CONTROL_CHAR_PATTERN, ' ');
  if (FORMULA_PREFIX_PATTERN.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/** Builds an RFC-4180 compliant, formula-safe CSV document from headers and rows. */
export function buildSafeCsv(
  headers: readonly string[],
  rows: readonly (readonly (string | number | boolean)[])[]
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.keys(value).every((key) => !FORBIDDEN_OBJECT_KEYS.has(key));
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isValidClinicRecord(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.region === 'string' &&
    isNonNegativeFiniteNumber(value.catchmentPopulation) &&
    isNonNegativeFiniteNumber(value.distanceKm) &&
    isNonNegativeFiniteNumber(value.baseLeadTimeDays) &&
    typeof value.accessCondition === 'string' &&
    VALID_ACCESS_CONDITIONS.has(value.accessCondition) &&
    typeof value.coldChainCapable === 'boolean' &&
    typeof value.coordinatorName === 'string'
  );
}

function isValidInventoryItemRecord(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    typeof value.id === 'string' &&
    typeof value.clinicId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.genericCode === 'string' &&
    typeof value.category === 'string' &&
    VALID_CATEGORIES.has(value.category) &&
    typeof value.unit === 'string' &&
    isNonNegativeFiniteNumber(value.currentStock) &&
    typeof value.coldChainRequired === 'boolean' &&
    typeof value.lotNumber === 'string' &&
    typeof value.expiryDate === 'string' &&
    isValidIsoDate(value.expiryDate) &&
    Array.isArray(value.dailyDispenseHistory) &&
    value.dailyDispenseHistory.every(isNonNegativeFiniteNumber) &&
    typeof value.lastUpdatedAt === 'string'
  );
}

function isValidResupplyOrderRecord(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    typeof value.id === 'string' &&
    typeof value.itemId === 'string' &&
    typeof value.clinicId === 'string' &&
    typeof value.medicineName === 'string' &&
    typeof value.unit === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isFinite(value.quantity) &&
    value.quantity > 0 &&
    typeof value.status === 'string' &&
    VALID_DISPATCH_STATUSES.has(value.status) &&
    typeof value.createdAt === 'string' &&
    typeof value.estimatedArrivalDate === 'string' &&
    typeof value.notes === 'string'
  );
}

function isValidAuditEntryRecord(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    typeof value.id === 'string' &&
    typeof value.timestamp === 'string' &&
    typeof value.type === 'string' &&
    VALID_TRANSACTION_TYPES.has(value.type) &&
    typeof value.clinicName === 'string' &&
    typeof value.medicineName === 'string' &&
    typeof value.quantityDelta === 'number' &&
    Number.isFinite(value.quantityDelta) &&
    typeof value.notes === 'string'
  );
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

/** Strict runtime type guard validating persisted state payloads before hydration. */
export function isValidPersistedState(payload: unknown): payload is PersistedInventoryState {
  if (!isPlainObject(payload) || payload.version !== STORAGE_CONFIG.SCHEMA_VERSION) {
    return false;
  }
  if (
    !Array.isArray(payload.clinics) ||
    !Array.isArray(payload.items) ||
    !Array.isArray(payload.orders) ||
    !Array.isArray(payload.auditLog)
  ) {
    return false;
  }
  return (
    payload.clinics.length > 0 &&
    payload.clinics.every(isValidClinicRecord) &&
    payload.items.every(isValidInventoryItemRecord) &&
    payload.orders.every(isValidResupplyOrderRecord) &&
    payload.auditLog.every(isValidAuditEntryRecord)
  );
}

export interface NewMedicineValidationResult {
  readonly valid: boolean;
  readonly errors: Readonly<Record<string, string>>;
}

export interface NewMedicineDraft {
  readonly clinicId: string;
  readonly name: string;
  readonly genericCode: string;
  readonly category: MedicineCategory;
  readonly unit: string;
  readonly currentStock: string;
  readonly avgDailyUsage: string;
  readonly lotNumber: string;
  readonly expiryDate: string;
  readonly coldChainRequired: boolean;
}

/** Validates all fields for a new medicine record, including cold-chain compatibility. */
export function validateNewMedicineDraft(
  draft: NewMedicineDraft,
  validClinicIds: ReadonlySet<string>,
  coldChainCapableClinicIds?: ReadonlySet<string>
): NewMedicineValidationResult {
  const errors: Record<string, string> = {};

  if (!validClinicIds.has(draft.clinicId)) {
    errors.clinicId = 'Select a valid remote clinic.';
  } else if (
    draft.coldChainRequired &&
    coldChainCapableClinicIds &&
    !coldChainCapableClinicIds.has(draft.clinicId)
  ) {
    errors.coldChainRequired =
      'Selected clinic lacks 2-8°C cold-chain storage. Assign to a cold-chain equipped clinic.';
  }

  if (sanitizeTextInput(draft.name, VALIDATION_LIMITS.MAX_MEDICINE_NAME_LENGTH).length < 2) {
    errors.name = 'Medicine name must be at least 2 characters.';
  }
  if (sanitizeTextInput(draft.genericCode, VALIDATION_LIMITS.MAX_GENERIC_CODE_LENGTH).length < 2) {
    errors.genericCode = 'Provide a WHO/ATC code or SKU identifier.';
  }
  if (sanitizeTextInput(draft.unit, VALIDATION_LIMITS.MAX_UNIT_LENGTH).length < 1) {
    errors.unit = 'Specify dispensing unit (e.g. tablets, vials, sachets).';
  }
  if (parseBoundedInteger(draft.currentStock, 0, VALIDATION_LIMITS.MAX_STOCK_QUANTITY) === null) {
    errors.currentStock = 'Enter a whole number between 0 and 100,000.';
  }
  if (parseBoundedInteger(draft.avgDailyUsage, 0, VALIDATION_LIMITS.MAX_DAILY_USAGE) === null) {
    errors.avgDailyUsage = 'Enter an estimated daily usage between 0 and 10,000.';
  }
  if (sanitizeTextInput(draft.lotNumber, VALIDATION_LIMITS.MAX_LOT_NUMBER_LENGTH).length < 3) {
    errors.lotNumber = 'Lot number must be at least 3 characters.';
  }
  if (!isValidIsoDate(draft.expiryDate)) {
    errors.expiryDate = 'Enter a valid expiry date (YYYY-MM-DD).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
