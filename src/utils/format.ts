import { AccessCondition, DispatchStatus, RiskLevel, TransactionType } from '../types/inventory.ts';

/**
 * Formats an ISO YYYY-MM-DD date string into a concise human-readable label (e.g., "Dec 12").
 */
export function formatShortDate(isoDate: string): string {
  const parsed = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(parsed));
}

/**
 * Formats a full ISO timestamp for audit logs.
 */
export function formatTimestamp(isoTimestamp: string): string {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(parsed));
}

/**
 * Formats integer counts with locale separators.
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function getRiskLabel(risk: RiskLevel): string {
  switch (risk) {
    case RiskLevel.STOCKOUT:
      return 'Stockout';
    case RiskLevel.CRITICAL:
      return 'Critical';
    case RiskLevel.WARNING:
      return 'Reorder Soon';
    case RiskLevel.HEALTHY:
      return 'Healthy';
  }
}

export function getAccessConditionLabel(condition: AccessCondition): string {
  switch (condition) {
    case AccessCondition.CLEAR:
      return 'Road Clear';
    case AccessCondition.SEASONAL_DELAY:
      return 'Seasonal Delay (+2d)';
    case AccessCondition.AIR_ONLY:
      return 'Air / Drone Only (+3d)';
  }
}

export function getDispatchStatusLabel(status: DispatchStatus): string {
  switch (status) {
    case DispatchStatus.REQUESTED:
      return 'Requested';
    case DispatchStatus.IN_TRANSIT:
      return 'In Transit';
    case DispatchStatus.DELIVERED:
      return 'Delivered';
  }
}

export function getTransactionTypeLabel(type: TransactionType): string {
  switch (type) {
    case TransactionType.DISPENSE:
      return 'Dispensed';
    case TransactionType.RESTOCK:
      return 'Restocked';
    case TransactionType.DISPATCH_CREATED:
      return 'Dispatch Created';
    case TransactionType.DISPATCH_DELIVERED:
      return 'Dispatch Delivered';
    case TransactionType.ITEM_ADDED:
      return 'SKU Added';
  }
}
