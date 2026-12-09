import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeChartGeometry, DEFAULT_CHART_DIMENSIONS } from './chartGeometry.ts';
import { type DailyProjectionPoint } from '../types/inventory.ts';

function buildCurve(values: readonly number[]): readonly DailyProjectionPoint[] {
  return values.map((projectedStock, idx) => ({
    dayOffset: idx,
    dateIso: `2026-12-${String(idx + 1).padStart(2, '0')}`,
    projectedStock,
    reorderPoint: 40,
    safetyStock: 15,
  }));
}

describe('Chart SVG Geometry Engine', () => {
  it('computes valid SVG line/area paths, axis ticks, and stockout index', () => {
    const curve = buildCurve([80, 60, 40, 20, 0, 0]);
    const geom = computeChartGeometry(curve, 40, 15, DEFAULT_CHART_DIMENSIONS);

    assert.ok(geom.linePath.startsWith('M '));
    assert.ok(geom.areaPath.endsWith(' Z'));
    assert.equal(geom.stockoutIndex, 4);
    assert.equal(geom.yTicks[0], 0);
    assert.ok(geom.yMax >= 90);
    assert.ok(geom.reorderY < geom.safetyY);
  });

  it('handles empty projection curves safely without NaN coordinates', () => {
    const geom = computeChartGeometry([], 0, 0);
    assert.equal(geom.linePath, '');
    assert.equal(geom.areaPath, '');
    assert.equal(geom.stockoutIndex, -1);
    assert.equal(Number.isFinite(geom.getY(0)), true);
  });
});
