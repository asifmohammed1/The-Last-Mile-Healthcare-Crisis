import { memo } from 'react';
import { Snowflake } from 'lucide-react';
import { InventoryForecast } from '../../types/inventory.ts';
import { FORECAST_CONFIG } from '../../config/constants.ts';
import { formatNumber, formatShortDate } from '../../utils/format.ts';
import { RiskIndicator } from '../RiskIndicator.tsx';

interface InventoryTableRowProps {
  readonly forecast: InventoryForecast;
  readonly onDispense: (forecast: InventoryForecast) => void;
  readonly onRestock: (forecast: InventoryForecast) => void;
  readonly onDispatch: (forecast: InventoryForecast) => void;
}

/** Memoized inventory ledger row displaying stock, burn rate, FEFO expiry, and quick actions. */
export const InventoryTableRow = memo(function InventoryTableRow({
  forecast,
  onDispense,
  onRestock,
  onDispatch,
}: InventoryTableRowProps) {
  const isExpiringSoon =
    forecast.daysUntilExpiry <= FORECAST_CONFIG.EXPIRY_ALERT_THRESHOLD_DAYS;

  return (
    <tr className="hover:bg-slate-50/70 transition-colors">
      <td className="py-3.5 pl-5 pr-3">
        <div className="flex items-center gap-1.5 font-medium text-slate-900">
          <span>{forecast.item.name}</span>
          {forecast.item.coldChainRequired && (
            <span title="Requires 2-8°C Cold Chain" aria-label="Requires cold chain">
              <Snowflake className="w-3.5 h-3.5 text-sky-700 shrink-0" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">
          {forecast.clinic.name} · {forecast.item.category} · {forecast.item.genericCode}
        </div>
      </td>

      <td className="py-3.5 px-3 text-right font-mono tabular-nums">
        <div className="font-semibold text-slate-900">
          {formatNumber(forecast.item.currentStock)}
        </div>
        <div className="text-xs text-slate-500">
          {forecast.item.unit}
          {forecast.inTransitQuantity > 0 ? ` (+${forecast.inTransitQuantity})` : ''}
        </div>
      </td>

      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
        <div>{forecast.adjustedDailyBurnRate.toFixed(1)}</div>
        <div className="text-xs text-slate-500">ROP {forecast.reorderPoint}</div>
      </td>

      <td className="py-3.5 px-3 text-right font-mono tabular-nums">
        <div className="font-medium text-slate-900">
          {forecast.daysOfStockRemaining !== null
            ? `${forecast.daysOfStockRemaining.toFixed(1)}d`
            : '∞'}
        </div>
        <div className="text-xs text-slate-500">
          {forecast.projectedStockoutDate
            ? formatShortDate(forecast.projectedStockoutDate)
            : 'Stable'}
        </div>
      </td>

      <td className="py-3.5 px-3">
        <div className="font-mono text-xs text-slate-800">{forecast.item.lotNumber}</div>
        <div
          className={`text-xs mt-0.5 ${
            isExpiringSoon ? 'text-amber-700 font-medium' : 'text-slate-500'
          }`}
        >
          Exp {formatShortDate(forecast.item.expiryDate)}
          {forecast.expiryWasteRiskUnits > 0
            ? ` · ${forecast.expiryWasteRiskUnits} at waste risk`
            : ''}
        </div>
      </td>

      <td className="py-3.5 px-3">
        <RiskIndicator risk={forecast.riskLevel} compact />
      </td>

      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onDispense(forecast)}
            disabled={forecast.item.currentStock <= 0}
            className="min-h-8 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded transition-colors cursor-pointer"
          >
            Dispense
          </button>
          <button
            type="button"
            onClick={() => onRestock(forecast)}
            className="min-h-8 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors cursor-pointer"
          >
            Restock
          </button>
          <button
            type="button"
            onClick={() => onDispatch(forecast)}
            className="min-h-8 px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded transition-colors cursor-pointer"
          >
            Order
          </button>
        </div>
      </td>
    </tr>
  );
});
