import { KeyboardEvent, memo, useState } from 'react';
import { InventoryForecast } from '../types/inventory.ts';
import { formatNumber, formatShortDate } from '../utils/format.ts';

interface ForecastChartProps {
  readonly forecast: InventoryForecast;
}

const CHART_WIDTH = 680;
const CHART_HEIGHT = 250;
const PAD_LEFT = 54;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 34;

/**
 * Lightweight, accessible 30-day inventory burn-down SVG chart.
 * Supports pointer hover and keyboard Left/Right inspection across daily projections.
 */
export const ForecastChart = memo(function ForecastChart({ forecast }: ForecastChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const curve = forecast.projectionCurve;
  if (curve.length === 0) {
    return null;
  }

  const clampedIndex = Math.min(selectedIndex, curve.length - 1);
  const activePoint = curve[clampedIndex];

  const maxDataVal = Math.max(
    forecast.reorderPoint,
    forecast.safetyStock,
    ...curve.map((pt) => pt.projectedStock),
    10
  );
  const yMax = Math.ceil((maxDataVal * 1.15) / 10) * 10;

  const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const getX = (dayIndex: number): number =>
    PAD_LEFT + (dayIndex / Math.max(1, curve.length - 1)) * plotW;

  const getY = (value: number): number =>
    PAD_TOP + plotH - (Math.min(yMax, Math.max(0, value)) / yMax) * plotH;

  const linePath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.projectedStock).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${getX(curve.length - 1).toFixed(1)} ${(PAD_TOP + plotH).toFixed(1)} L ${PAD_LEFT} ${(PAD_TOP + plotH).toFixed(1)} Z`;

  const reorderY = getY(forecast.reorderPoint);
  const safetyY = getY(forecast.safetyStock);
  const yTicks = [0, Math.round(yMax / 2), yMax];
  const xTickIndices = [0, 7, 14, 21, 30].filter((idx) => idx < curve.length);

  const stockoutIndex = curve.findIndex((pt, idx) => idx > 0 && pt.projectedStock === 0);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSelectedIndex((prev) => Math.min(curve.length - 1, prev + 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setSelectedIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setSelectedIndex(curve.length - 1);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-teal-700 inline-block" aria-hidden="true" />
            <span>Projected Stock ({forecast.item.unit})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t border-dashed border-amber-700 inline-block" aria-hidden="true" />
            <span>Reorder Point ({formatNumber(forecast.reorderPoint)})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t border-dotted border-red-700 inline-block" aria-hidden="true" />
            <span>Safety Floor ({formatNumber(forecast.safetyStock)})</span>
          </span>
        </div>

        <div className="font-mono tabular-nums text-slate-800 font-medium">
          Day +{activePoint.dayOffset} ({formatShortDate(activePoint.dateIso)}):{' '}
          {formatNumber(activePoint.projectedStock)} {forecast.item.unit}
        </div>
      </div>

      <div
        role="region"
        aria-label={`30-day stock projection chart for ${forecast.item.name} at ${forecast.clinic.name}. Use Left and Right arrow keys to inspect daily stock levels.`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="w-full rounded-md border border-slate-200 bg-slate-50/50 p-2 focus-visible:ring-2 focus-visible:ring-teal-700"
      >
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto block select-none"
          aria-hidden="true"
        >
          {/* Horizontal gridlines & Y labels */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={PAD_LEFT - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {formatNumber(tick)}
                </text>
              </g>
            );
          })}

          {/* Projected stock area & curve */}
          <path d={areaPath} fill="#0f766e" fillOpacity="0.08" />
          <path
            d={linePath}
            fill="none"
            stroke="#0f766e"
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Reorder Point reference line */}
          <line
            x1={PAD_LEFT}
            y1={reorderY}
            x2={CHART_WIDTH - PAD_RIGHT}
            y2={reorderY}
            stroke="#b45309"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          {/* Safety Stock floor line */}
          <line
            x1={PAD_LEFT}
            y1={safetyY}
            x2={CHART_WIDTH - PAD_RIGHT}
            y2={safetyY}
            stroke="#dc2626"
            strokeWidth="1.25"
            strokeDasharray="2 3"
          />

          {/* Projected stockout marker */}
          {stockoutIndex > 0 && (
            <circle
              cx={getX(stockoutIndex)}
              cy={getY(0)}
              r="5"
              fill="#dc2626"
              stroke="#ffffff"
              strokeWidth="2"
            />
          )}

          {/* Active inspection crosshair */}
          <line
            x1={getX(clampedIndex)}
            y1={PAD_TOP}
            x2={getX(clampedIndex)}
            y2={PAD_TOP + plotH}
            stroke="#475569"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={getX(clampedIndex)}
            cy={getY(activePoint.projectedStock)}
            r="4.5"
            fill="#0f766e"
            stroke="#ffffff"
            strokeWidth="2"
          />

          {/* X-axis tick labels */}
          {xTickIndices.map((idx) => (
            <text
              key={idx}
              x={getX(idx)}
              y={CHART_HEIGHT - 10}
              textAnchor="middle"
              className="fill-slate-500 text-[11px] font-mono"
            >
              {idx === 0 ? 'Today' : formatShortDate(curve[idx].dateIso)}
            </text>
          ))}

          {/* Interactive hit strips for smooth pointer inspection */}
          {curve.map((pt, idx) => {
            const stripW = plotW / curve.length;
            return (
              <rect
                key={pt.dayOffset}
                x={getX(idx) - stripW / 2}
                y={PAD_TOP}
                width={stripW}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => setSelectedIndex(idx)}
                className="cursor-crosshair"
              />
            );
          })}
        </svg>

        {/* Screen-reader textual summary */}
        <p className="sr-only">
          Current stock is {forecast.item.currentStock} {forecast.item.unit}. Adjusted daily burn
          rate is {forecast.adjustedDailyBurnRate} {forecast.item.unit} per day. Reorder point is{' '}
          {forecast.reorderPoint} {forecast.item.unit}.{' '}
          {forecast.projectedStockoutDate
            ? `Projected stockout date is ${forecast.projectedStockoutDate}.`
            : 'No stockout projected.'}
        </p>
      </div>
    </div>
  );
});
