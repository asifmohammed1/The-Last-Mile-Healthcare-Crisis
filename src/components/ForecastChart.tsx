import { type KeyboardEvent, memo, useMemo, useState } from 'react';
import { type InventoryForecast } from '../types/inventory.ts';
import { CHART_PALETTE } from '../config/constants.ts';
import {
  computeChartGeometry,
  DEFAULT_CHART_DIMENSIONS,
} from '../utils/chartGeometry.ts';
import { formatNumber, formatShortDate } from '../utils/format.ts';
import { ForecastLegend } from './overview/ForecastLegend.tsx';

interface ForecastChartProps {
  readonly forecast: InventoryForecast;
}

const { width: CHART_WIDTH, height: CHART_HEIGHT, padLeft, padRight, padTop } =
  DEFAULT_CHART_DIMENSIONS;

/**
 * Lightweight, accessible 30-day inventory burn-down SVG chart.
 * Supports pointer hover and keyboard Left/Right inspection across daily projections.
 */
export const ForecastChart = memo(function ForecastChart({ forecast }: ForecastChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const curve = forecast.projectionCurve;

  const geometry = useMemo(
    () =>
      computeChartGeometry(
        curve,
        forecast.reorderPoint,
        forecast.safetyStock,
        DEFAULT_CHART_DIMENSIONS
      ),
    [curve, forecast.reorderPoint, forecast.safetyStock]
  );

  if (curve.length === 0) {
    return null;
  }

  const clampedIndex = Math.min(selectedIndex, curve.length - 1);
  const activePoint = curve[clampedIndex];
  const { plotWidth, plotHeight, yTicks, xTickIndices, getX, getY } = geometry;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keyHandlers: Readonly<Record<string, () => void>> = {
      ArrowRight: () => setSelectedIndex((prev) => Math.min(curve.length - 1, prev + 1)),
      ArrowLeft: () => setSelectedIndex((prev) => Math.max(0, prev - 1)),
      Home: () => setSelectedIndex(0),
      End: () => setSelectedIndex(curve.length - 1),
    };
    const handler = keyHandlers[event.key];
    if (handler) {
      event.preventDefault();
      handler();
    }
  };

  return (
    <div className="space-y-3">
      <ForecastLegend
        unit={forecast.item.unit}
        reorderPoint={forecast.reorderPoint}
        safetyStock={forecast.safetyStock}
        activePoint={activePoint}
      />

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
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={CHART_WIDTH - padRight}
                  y2={y}
                  stroke={CHART_PALETTE.GRID}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {formatNumber(tick)}
                </text>
              </g>
            );
          })}

          <path d={geometry.areaPath} fill={CHART_PALETTE.PRIMARY_LINE} fillOpacity="0.08" />
          <path
            d={geometry.linePath}
            fill="none"
            stroke={CHART_PALETTE.PRIMARY_LINE}
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <line
            x1={padLeft}
            y1={geometry.reorderY}
            x2={CHART_WIDTH - padRight}
            y2={geometry.reorderY}
            stroke={CHART_PALETTE.REORDER_THRESHOLD}
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          <line
            x1={padLeft}
            y1={geometry.safetyY}
            x2={CHART_WIDTH - padRight}
            y2={geometry.safetyY}
            stroke={CHART_PALETTE.SAFETY_FLOOR}
            strokeWidth="1.25"
            strokeDasharray="2 3"
          />

          {geometry.stockoutIndex > 0 && (
            <circle
              cx={getX(geometry.stockoutIndex)}
              cy={getY(0)}
              r="5"
              fill={CHART_PALETTE.SAFETY_FLOOR}
              stroke={CHART_PALETTE.MARKER_STROKE}
              strokeWidth="2"
            />
          )}

          <line
            x1={getX(clampedIndex)}
            y1={padTop}
            x2={getX(clampedIndex)}
            y2={padTop + plotHeight}
            stroke={CHART_PALETTE.CROSSHAIR}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={getX(clampedIndex)}
            cy={getY(activePoint.projectedStock)}
            r="4.5"
            fill={CHART_PALETTE.PRIMARY_LINE}
            stroke={CHART_PALETTE.MARKER_STROKE}
            strokeWidth="2"
          />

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

          {curve.map((pt, idx) => {
            const stripW = plotWidth / curve.length;
            return (
              <rect
                key={pt.dayOffset}
                x={getX(idx) - stripW / 2}
                y={padTop}
                width={stripW}
                height={plotHeight}
                fill="transparent"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => setSelectedIndex(idx)}
                className="cursor-crosshair"
              />
            );
          })}
        </svg>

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
