import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSeedState } from '../data/seedData.ts';
import { forecastInventoryItem } from './forecasting.ts';
import { filterAndSortForecasts } from './inventoryQuery.ts';
import { RiskLevel } from '../types/inventory.ts';

describe('Inventory Query Filtering & Sorting', () => {
  const refDate = new Date('2026-06-01T00:00:00Z');
  const seed = createSeedState(refDate);
  const clinicMap = new Map(seed.clinics.map((c) => [c.id, c]));
  const forecasts = seed.items
    .map((item) => {
      const clinic = clinicMap.get(item.clinicId);
      return clinic ? forecastInventoryItem(item, clinic, seed.orders, undefined, refDate) : null;
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  it('filters by clinic ID accurately', () => {
    const result = filterAndSortForecasts(forecasts, {
      searchQuery: '',
      clinicId: 'clinic-riverbend',
      riskFilter: 'ALL',
      sortKey: 'risk',
      ascending: true,
    });

    assert.ok(result.length > 0);
    assert.ok(result.every((f) => f.clinic.id === 'clinic-riverbend'));
  });

  it('filters urgent versus healthy risk states cleanly', () => {
    const urgent = filterAndSortForecasts(forecasts, {
      searchQuery: '',
      clinicId: 'ALL',
      riskFilter: 'URGENT',
      sortKey: 'risk',
      ascending: true,
    });
    const healthy = filterAndSortForecasts(forecasts, {
      searchQuery: '',
      clinicId: 'ALL',
      riskFilter: RiskLevel.HEALTHY,
      sortKey: 'risk',
      ascending: true,
    });

    assert.ok(urgent.every((f) => f.riskLevel !== RiskLevel.HEALTHY));
    assert.ok(healthy.every((f) => f.riskLevel === RiskLevel.HEALTHY));
    assert.equal(urgent.length + healthy.length, forecasts.length);
  });

  it('matches search queries across medicine name, WHO code, lot, and clinic', () => {
    const byCode = filterAndSortForecasts(forecasts, {
      searchQuery: 'WHO-H01BB02',
      clinicId: 'ALL',
      riskFilter: 'ALL',
      sortKey: 'name',
      ascending: true,
    });
    assert.equal(byCode.length, 1);
    assert.match(byCode[0].item.name, /Oxytocin/i);

    const byLot = filterAndSortForecasts(forecasts, {
      searchQuery: 'ZN-2607E',
      clinicId: 'ALL',
      riskFilter: 'ALL',
      sortKey: 'name',
      ascending: true,
    });
    assert.equal(byLot.length, 1);
    assert.match(byLot[0].item.name, /Zinc/i);
  });

  it('sorts ascending and descending by stock count and expiry days', () => {
    const ascStock = filterAndSortForecasts(forecasts, {
      searchQuery: '',
      clinicId: 'ALL',
      riskFilter: 'ALL',
      sortKey: 'stock',
      ascending: true,
    });
    const descStock = filterAndSortForecasts(forecasts, {
      searchQuery: '',
      clinicId: 'ALL',
      riskFilter: 'ALL',
      sortKey: 'stock',
      ascending: false,
    });

    assert.ok(ascStock[0].item.currentStock <= ascStock[ascStock.length - 1].item.currentStock);
    assert.equal(ascStock[0].item.id, descStock[descStock.length - 1].item.id);

    const ascExpiry = filterAndSortForecasts(forecasts, {
      searchQuery: '',
      clinicId: 'ALL',
      riskFilter: 'ALL',
      sortKey: 'expiry',
      ascending: true,
    });
    assert.ok(ascExpiry[0].daysUntilExpiry <= ascExpiry[ascExpiry.length - 1].daysUntilExpiry);
  });
});
