import { MedicineCategory, TransactionType } from '../types/inventory.ts';
import { VALIDATION_LIMITS } from '../config/constants.ts';

export {
  isValidPersistedState,
  MAX_STORAGE_PAYLOAD_BYTES,
  safeParsePersistedJson,
} from './stateSchema.ts';

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/g;
const HTML_ANGLE_PATTERN = /[<>]/g;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

const VALID_CATEGORIES = new Set<string>(Object.values(MedicineCategory));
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

function validateClinicAssignment(
  draft: NewMedicineDraft,
  validClinicIds: ReadonlySet<string>,
  coldChainCapableClinicIds?: ReadonlySet<string>
): Record<string, string> {
  if (!validClinicIds.has(draft.clinicId)) {
    return { clinicId: 'Select a valid remote clinic.' };
  }
  const lacksColdChain =
    draft.coldChainRequired &&
    Boolean(coldChainCapableClinicIds) &&
    !coldChainCapableClinicIds?.has(draft.clinicId);
  if (lacksColdChain) {
    return {
      coldChainRequired:
        'Selected clinic lacks 2-8°C cold-chain storage. Assign to a cold-chain equipped clinic.',
    };
  }
  return {};
}

/** Validates all fields for a new medicine record, including cold-chain compatibility. */
export function validateNewMedicineDraft(
  draft: NewMedicineDraft,
  validClinicIds: ReadonlySet<string>,
  coldChainCapableClinicIds?: ReadonlySet<string>
): NewMedicineValidationResult {
  const errors: Record<string, string> = validateClinicAssignment(
    draft,
    validClinicIds,
    coldChainCapableClinicIds
  );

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
