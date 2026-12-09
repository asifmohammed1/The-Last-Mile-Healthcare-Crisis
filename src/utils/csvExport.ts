import { type InventoryForecast } from '../types/inventory.ts';
import { buildSafeCsv } from './validation.ts';
import { getRiskLabel } from './format.ts';

const INVENTORY_CSV_HEADERS: readonly string[] = [
  'Clinic',
  'Region',
  'Medicine',
  'WHO Code',
  'Category',
  'Lot Number',
  'Expiry Date',
  'On Hand',
  'Unit',
  'In Transit',
  'Daily Burn Rate',
  'Reorder Point',
  'Days Remaining',
  'Risk Status',
  'Recommended Order',
];

/** Serializes forecasted clinic inventory records into a formula-safe CSV string. */
export function serializeInventoryCsv(forecasts: readonly InventoryForecast[]): string {
  const rows = forecasts.map((f) => [
    f.clinic.name,
    f.clinic.region,
    f.item.name,
    f.item.genericCode,
    f.item.category,
    f.item.lotNumber,
    f.item.expiryDate,
    f.item.currentStock,
    f.item.unit,
    f.inTransitQuantity,
    f.adjustedDailyBurnRate,
    f.reorderPoint,
    f.daysOfStockRemaining ?? 'N/A',
    getRiskLabel(f.riskLevel),
    f.recommendedOrderQty,
  ]);
  return buildSafeCsv(INVENTORY_CSV_HEADERS, rows);
}

/** Triggers a safe client-side CSV download and immediately revokes the object URL. */
export function downloadInventoryCsv(forecasts: readonly InventoryForecast[]): void {
  const csvContent = serializeInventoryCsv(forecasts);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `medreach-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
