/**
 * Centralized clinical supply-chain and application configuration constants.
 * Eliminates magic numbers across forecasting, validation, persistence, and UI modules.
 */

export const STORAGE_CONFIG = {
  KEY: 'medreach_inventory_state_v1',
  SCHEMA_VERSION: 1,
  MAX_PAYLOAD_BYTES: 512 * 1024,
  MAX_AUDIT_ENTRIES: 200,
} as const;

export const FORECAST_CONFIG = {
  /** 95% one-sided clinical service level Z-score for remote safety stock buffering. */
  CLINICAL_SERVICE_LEVEL_Z: 1.65,
  /** EWMA smoothing factor prioritizing recent 3–5 day demand velocity. */
  EWMA_ALPHA: 0.35,
  /** Target inventory coverage horizon (days) for preventive replenishment orders. */
  TARGET_COVERAGE_DAYS: 30,
  /** Forecast chart projection horizon in calendar days. */
  PROJECTION_HORIZON_DAYS: 30,
  /** Additional warning buffer (days) beyond effective clinic delivery lead time. */
  WARNING_BUFFER_DAYS: 5,
  /** Days before expiration at which FEFO expiry waste alerts activate. */
  EXPIRY_ALERT_THRESHOLD_DAYS: 45,
  /** Pack rounding increment for clean replenishment order quantities. */
  ORDER_PACK_INCREMENT: 10,
  /** Default number of historical daily consumption points initialized for new SKUs. */
  DEFAULT_HISTORY_DAYS: 14,
  MIN_SCENARIO_DELAY_DAYS: 0,
  MAX_SCENARIO_DELAY_DAYS: 10,
  MIN_SCENARIO_SURGE_PERCENT: 0,
  MAX_SCENARIO_SURGE_PERCENT: 100,
} as const;

export const VALIDATION_LIMITS = {
  MAX_STOCK_QUANTITY: 100_000,
  MAX_DAILY_USAGE: 10_000,
  MAX_MEDICINE_NAME_LENGTH: 80,
  MAX_GENERIC_CODE_LENGTH: 24,
  MAX_UNIT_LENGTH: 24,
  MAX_LOT_NUMBER_LENGTH: 32,
  MAX_NOTES_LENGTH: 160,
  DEFAULT_EXPIRY_OFFSET_DAYS: 180,
} as const;

export const UI_CONFIG = {
  TOAST_DURATION_MS: 4500,
} as const;
