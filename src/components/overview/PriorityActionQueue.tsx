import { ArrowRight } from 'lucide-react';
import { type InventoryForecast } from '../../types/inventory.ts';
import { formatNumber } from '../../utils/format.ts';
import { RiskIndicator } from '../RiskIndicator.tsx';

interface PriorityActionQueueProps {
  readonly urgentForecasts: readonly InventoryForecast[];
  readonly selectedItemId: string;
  readonly onSelectItem: (itemId: string) => void;
  readonly onRequestDispatch: (forecast: InventoryForecast) => void;
  readonly onNavigateInventory: () => void;
}

/** Displays urgent stockout and reorder alerts ranked by clinical priority. */
export function PriorityActionQueue({
  urgentForecasts,
  selectedItemId,
  onSelectItem,
  onRequestDispatch,
  onNavigateInventory,
}: PriorityActionQueueProps) {
  return (
    <section
      aria-labelledby="action-queue-heading"
      className="xl:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200"
    >
      <div className="p-5 flex items-center justify-between gap-3">
        <div>
          <h2 id="action-queue-heading" className="text-base font-semibold text-slate-900">
            Preventive Action Queue
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked by predicted depletion relative to clinic delivery lead time
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateInventory}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>All Inventory</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {urgentForecasts.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            All clinics are above safety stock thresholds
          </p>
          <p className="text-xs text-slate-500">
            Use the stress-test simulator to evaluate monsoon road delays or seasonal demand
            surges.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {urgentForecasts.map((forecast) => {
            const isSelected = selectedItemId === forecast.item.id;
            return (
              <li
                key={forecast.item.id}
                className={`p-4 transition-colors ${
                  isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectItem(forecast.item.id)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span className="block text-sm font-semibold text-slate-900 truncate">
                      {forecast.item.name}
                    </span>
                    <span className="block mt-0.5 text-xs text-slate-500">
                      {forecast.clinic.name} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatNumber(forecast.item.currentStock)} {forecast.item.unit}
                      </span>{' '}
                      left
                      {forecast.inTransitQuantity > 0
                        ? ` · ${formatNumber(forecast.inTransitQuantity)} in transit`
                        : ''}
                    </span>
                  </button>
                  <RiskIndicator risk={forecast.riskLevel} compact />
                </div>

                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {forecast.riskReason}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {forecast.recommendedOrderQty > 0
                      ? `Suggested order: ${formatNumber(forecast.recommendedOrderQty)} ${forecast.item.unit}`
                      : 'Covered by in-transit shipment'}
                  </span>

                  <button
                    type="button"
                    onClick={() => onRequestDispatch(forecast)}
                    className="min-h-9 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Dispatch
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
