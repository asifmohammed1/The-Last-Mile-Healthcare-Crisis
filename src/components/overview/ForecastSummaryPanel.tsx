import { Snowflake, Truck } from 'lucide-react';
import { type InventoryForecast } from '../../types/inventory.ts';
import { formatNumber, formatShortDate } from '../../utils/format.ts';
import { RiskIndicator } from '../RiskIndicator.tsx';
import { ForecastChart } from '../ForecastChart.tsx';

interface ForecastSummaryPanelProps {
  readonly forecast: InventoryForecast;
  readonly onOpenDispense: (forecast: InventoryForecast) => void;
  readonly onRequestDispatch: (forecast: InventoryForecast) => void;
}

/** Displays selected SKU metadata, 30-day chart, quantitative metrics, and direct actions. */
export function ForecastSummaryPanel({
  forecast,
  onOpenDispense,
  onRequestDispatch,
}: ForecastSummaryPanelProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
            <span>{forecast.item.name}</span>
            {forecast.item.coldChainRequired && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-sky-700">
                <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cold Chain 2-8°C</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {forecast.clinic.name} · {forecast.clinic.region} · Lot {forecast.item.lotNumber} ·
            Exp {formatShortDate(forecast.item.expiryDate)}
          </p>
        </div>
        <RiskIndicator risk={forecast.riskLevel} />
      </div>

      {/* Key resets inspection day cursor cleanly whenever the active SKU changes */}
      <ForecastChart key={forecast.item.id} forecast={forecast} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-slate-200">
        <div>
          <span className="block text-xs text-slate-500">On Hand / In Transit</span>
          <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
            {formatNumber(forecast.item.currentStock)} /{' '}
            {formatNumber(forecast.inTransitQuantity)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-slate-500">Daily Burn Rate</span>
          <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
            {forecast.adjustedDailyBurnRate.toFixed(1)}/day
          </span>
        </div>
        <div>
          <span className="block text-xs text-slate-500">Projected Stockout</span>
          <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
            {forecast.projectedStockoutDate
              ? `${formatShortDate(forecast.projectedStockoutDate)} (${forecast.daysOfStockRemaining?.toFixed(1)}d)`
              : 'None'}
          </span>
        </div>
        <div>
          <span className="block text-xs text-slate-500">Effective Lead Time</span>
          <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
            {forecast.effectiveLeadTimeDays} days
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-600">
          {forecast.recommendedOrderQty > 0
            ? `Recommended preventive dispatch: ${formatNumber(forecast.recommendedOrderQty)} ${forecast.item.unit} for 30-day target coverage.`
            : 'No immediate resupply required under current parameters.'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDispense(forecast)}
            disabled={forecast.item.currentStock <= 0}
            className="min-h-10 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Record Dispensing
          </button>
          <button
            type="button"
            onClick={() => onRequestDispatch(forecast)}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Order Resupply</span>
          </button>
        </div>
      </div>
    </>
  );
}
