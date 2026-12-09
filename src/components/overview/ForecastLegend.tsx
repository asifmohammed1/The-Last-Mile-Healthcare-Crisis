import { type DailyProjectionPoint } from '../../types/inventory.ts';
import { formatNumber, formatShortDate } from '../../utils/format.ts';

interface ForecastLegendProps {
  readonly unit: string;
  readonly reorderPoint: number;
  readonly safetyStock: number;
  readonly activePoint: DailyProjectionPoint;
}

/** Legend and active-day cursor readout for the 30-day stock projection chart. */
export function ForecastLegend({
  unit,
  reorderPoint,
  safetyStock,
  activePoint,
}: ForecastLegendProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
      <div className="flex flex-wrap items-center gap-4">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-teal-700 inline-block" aria-hidden="true" />
          <span>Projected Stock ({unit})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-0.5 border-t border-dashed border-amber-700 inline-block"
            aria-hidden="true"
          />
          <span>Reorder Point ({formatNumber(reorderPoint)})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-0.5 border-t border-dotted border-red-700 inline-block"
            aria-hidden="true"
          />
          <span>Safety Floor ({formatNumber(safetyStock)})</span>
        </span>
      </div>

      <div className="font-mono tabular-nums text-slate-800 font-medium">
        Day +{activePoint.dayOffset} ({formatShortDate(activePoint.dateIso)}):{' '}
        {formatNumber(activePoint.projectedStock)} {unit}
      </div>
    </div>
  );
}
