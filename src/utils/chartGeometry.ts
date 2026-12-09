import { type DailyProjectionPoint } from '../types/inventory.ts';

export interface ChartDimensions {
  readonly width: number;
  readonly height: number;
  readonly padLeft: number;
  readonly padRight: number;
  readonly padTop: number;
  readonly padBottom: number;
}

export const DEFAULT_CHART_DIMENSIONS: ChartDimensions = {
  width: 680,
  height: 250,
  padLeft: 54,
  padRight: 20,
  padTop: 20,
  padBottom: 34,
};

export interface ComputedChartGeometry {
  readonly plotWidth: number;
  readonly plotHeight: number;
  readonly yMax: number;
  readonly yTicks: readonly number[];
  readonly xTickIndices: readonly number[];
  readonly linePath: string;
  readonly areaPath: string;
  readonly reorderY: number;
  readonly safetyY: number;
  readonly stockoutIndex: number;
  readonly getX: (dayIndex: number) => number;
  readonly getY: (value: number) => number;
}

const WEEKLY_TICK_OFFSETS = [0, 7, 14, 21, 30] as const;

/**
 * Pure SVG coordinate projection engine for the 30-day stockout trajectory chart.
 * Separates mathematical scaling from React presentation for clean testability.
 */
export function computeChartGeometry(
  curve: readonly DailyProjectionPoint[],
  reorderPoint: number,
  safetyStock: number,
  dimensions: ChartDimensions = DEFAULT_CHART_DIMENSIONS
): ComputedChartGeometry {
  const { width, height, padLeft, padRight, padTop, padBottom } = dimensions;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const maxDataVal = Math.max(
    reorderPoint,
    safetyStock,
    ...curve.map((pt) => pt.projectedStock),
    10
  );
  const yMax = Math.ceil((maxDataVal * 1.15) / 10) * 10;

  const lastIndex = Math.max(1, curve.length - 1);
  const getX = (dayIndex: number): number => padLeft + (dayIndex / lastIndex) * plotWidth;
  const getY = (value: number): number =>
    padTop + plotHeight - (Math.min(yMax, Math.max(0, value)) / yMax) * plotHeight;

  const linePath = curve
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(pt.projectedStock).toFixed(1)}`
    )
    .join(' ');

  const baselineY = (padTop + plotHeight).toFixed(1);
  const areaPath =
    curve.length > 0
      ? `${linePath} L ${getX(curve.length - 1).toFixed(1)} ${baselineY} L ${padLeft} ${baselineY} Z`
      : '';

  const yTicks = [0, Math.round(yMax / 2), yMax];
  const xTickIndices = WEEKLY_TICK_OFFSETS.filter((idx) => idx < curve.length);
  const stockoutIndex = curve.findIndex((pt, idx) => idx > 0 && pt.projectedStock === 0);

  return {
    plotWidth,
    plotHeight,
    yMax,
    yTicks,
    xTickIndices,
    linePath,
    areaPath,
    reorderY: getY(reorderPoint),
    safetyY: getY(safetyStock),
    stockoutIndex,
    getX,
    getY,
  };
}
