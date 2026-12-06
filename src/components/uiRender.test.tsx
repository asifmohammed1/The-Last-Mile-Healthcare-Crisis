import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { createSeedState } from '../data/seedData.ts';
import { forecastInventoryItem, summarizeNetworkHealth } from '../domain/forecasting.ts';
import { serializeInventoryCsv } from '../utils/csvExport.ts';
import { RiskLevel } from '../types/inventory.ts';
import { RiskIndicator } from './RiskIndicator.tsx';
import { OverviewView } from './OverviewView.tsx';
import { InventoryView } from './InventoryView.tsx';
import { DispatchView } from './DispatchView.tsx';
import { AuditLogView } from './AuditLogView.tsx';

const REF_DATE = new Date('2026-12-05T00:00:00Z');
const noop = () => {};

function buildSampleForecasts() {
  const seed = createSeedState(REF_DATE);
  const clinicMap = new Map(seed.clinics.map((c) => [c.id, c]));
  const forecasts = seed.items.flatMap((item) => {
    const clinic = clinicMap.get(item.clinicId);
    if (!clinic) {
      return [];
    }
    return [
      forecastInventoryItem(
        item,
        clinic,
        seed.orders,
        { extraDelayDays: 0, demandSurgePercent: 0 },
        REF_DATE
      ),
    ];
  });
  const summary = summarizeNetworkHealth(forecasts, seed.orders);
  return { seed, forecasts, summary };
}

describe('UI Component & Accessibility Markup Verification', () => {
  it('renders non-color-only RiskIndicator labels and aria-hidden icons for every risk level', () => {
    for (const level of Object.values(RiskLevel)) {
      const html = renderToStaticMarkup(<RiskIndicator risk={level} />);
      assert.ok(html.includes('aria-hidden="true"'), `Missing aria-hidden icon for ${level}`);
      assert.ok(html.includes('<span'), `Missing explicit text label for ${level}`);
    }
  });

  it('renders OverviewView with KPI metrics, SVG forecast chart, screen-reader summary, and accessible sliders', () => {
    const { forecasts, summary } = buildSampleForecasts();
    const html = renderToStaticMarkup(
      <OverviewView
        forecasts={forecasts}
        summary={summary}
        scenario={{ extraDelayDays: 2, demandSurgePercent: 30 }}
        onChangeScenario={noop}
        onRequestDispatch={noop}
        onOpenDispense={noop}
        onNavigateInventory={noop}
      />
    );

    assert.ok(html.includes('30-Day Predictive Stockout Trajectory'));
    assert.ok(html.includes('<svg'));
    assert.ok(html.includes('aria-valuetext="2 extra transport delay days"'));
    assert.ok(html.includes('aria-valuetext="30 percent demand surge"'));
    assert.ok(html.includes('Preventive Action Queue'));
  });

  it('renders InventoryView with accessible table semantics, scope="col", and aria-sort', () => {
    const { seed, forecasts } = buildSampleForecasts();
    const html = renderToStaticMarkup(
      <InventoryView
        forecasts={forecasts}
        clinics={seed.clinics}
        onDispense={noop}
        onRestock={noop}
        onDispatch={noop}
        onAddMedicine={noop}
      />
    );

    assert.ok(html.includes('<table'));
    assert.ok(html.includes('scope="col"'));
    assert.ok(html.includes('aria-sort="ascending"'));
    assert.ok(html.includes('Export CSV'));
  });

  it('renders DispatchView with remote clinic profiles and resupply workflow controls', () => {
    const { seed, forecasts } = buildSampleForecasts();
    const html = renderToStaticMarkup(
      <DispatchView
        clinics={seed.clinics}
        forecasts={forecasts}
        orders={seed.orders}
        onAdvanceStatus={noop}
      />
    );

    assert.ok(html.includes('Highland Valley Clinic'));
    assert.ok(html.includes('Confirm Delivery'));
    assert.ok(html.includes('Mark In Transit'));
  });

  it('renders AuditLogView with immutable event table and reset action', () => {
    const { seed } = buildSampleForecasts();
    const html = renderToStaticMarkup(
      <AuditLogView entries={seed.auditLog} onRequestReset={noop} />
    );

    assert.ok(html.includes('Supply Chain Audit Ledger'));
    assert.ok(html.includes('Reset Demo Data'));
  });

  it('serializes forecasted clinic inventory to RFC-4180 formula-safe CSV', () => {
    const { forecasts } = buildSampleForecasts();
    const csv = serializeInventoryCsv(forecasts);
    assert.ok(csv.startsWith('"Clinic","Region","Medicine"'));
    assert.ok(csv.includes('Highland Valley Clinic'));
  });
});
