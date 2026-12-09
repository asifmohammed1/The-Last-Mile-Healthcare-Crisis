import { type InventoryForecast, RiskLevel } from '../types/inventory.ts';
import { RISK_PRIORITY } from './forecasting.ts';

export type InventorySortKey = 'risk' | 'name' | 'stock' | 'days' | 'expiry';
export type InventoryRiskFilter = 'ALL' | 'URGENT' | RiskLevel.HEALTHY;

export interface InventoryQueryCriteria {
  readonly searchQuery: string;
  readonly clinicId: string;
  readonly riskFilter: InventoryRiskFilter;
  readonly sortKey: InventorySortKey;
  readonly ascending: boolean;
}

function compareDaysRemaining(a: InventoryForecast, b: InventoryForecast): number {
  return (
    (a.daysOfStockRemaining ?? Number.POSITIVE_INFINITY) -
    (b.daysOfStockRemaining ?? Number.POSITIVE_INFINITY)
  );
}

/** Deterministic comparator for sorting inventory forecasts by clinical urgency or attribute. */
export function compareForecasts(
  a: InventoryForecast,
  b: InventoryForecast,
  sortKey: InventorySortKey
): number {
  switch (sortKey) {
    case 'risk': {
      const priorityDiff = RISK_PRIORITY[a.riskLevel] - RISK_PRIORITY[b.riskLevel];
      return priorityDiff !== 0 ? priorityDiff : compareDaysRemaining(a, b);
    }
    case 'name':
      return a.item.name.localeCompare(b.item.name);
    case 'stock':
      return a.item.currentStock - b.item.currentStock;
    case 'days':
      return compareDaysRemaining(a, b);
    case 'expiry':
      return a.daysUntilExpiry - b.daysUntilExpiry;
  }
}

function matchesSearchQuery(forecast: InventoryForecast, normalizedQuery: string): boolean {
  if (normalizedQuery.length === 0) {
    return true;
  }
  const haystack =
    `${forecast.item.name} ${forecast.item.genericCode} ${forecast.item.category} ${forecast.item.lotNumber} ${forecast.clinic.name} ${forecast.clinic.region}`.toLowerCase();
  return haystack.includes(normalizedQuery);
}

function matchesRiskFilter(forecast: InventoryForecast, riskFilter: InventoryRiskFilter): boolean {
  if (riskFilter === 'URGENT') {
    return forecast.riskLevel !== RiskLevel.HEALTHY;
  }
  if (riskFilter === RiskLevel.HEALTHY) {
    return forecast.riskLevel === RiskLevel.HEALTHY;
  }
  return true;
}

/** Pure, testable query function filtering and sorting clinic inventory forecasts. */
export function filterAndSortForecasts(
  forecasts: readonly InventoryForecast[],
  criteria: InventoryQueryCriteria
): readonly InventoryForecast[] {
  const normalizedQuery = criteria.searchQuery.trim().toLowerCase();

  const matched = forecasts.filter((forecast) => {
    if (criteria.clinicId !== 'ALL' && forecast.clinic.id !== criteria.clinicId) {
      return false;
    }
    return (
      matchesRiskFilter(forecast, criteria.riskFilter) &&
      matchesSearchQuery(forecast, normalizedQuery)
    );
  });

  const direction = criteria.ascending ? 1 : -1;
  return [...matched].sort((a, b) => compareForecasts(a, b, criteria.sortKey) * direction);
}
