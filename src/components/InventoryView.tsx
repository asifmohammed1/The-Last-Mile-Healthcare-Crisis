import { useCallback, useMemo, useState } from 'react';
import { Clinic, InventoryForecast, RiskLevel } from '../types/inventory.ts';
import { RISK_PRIORITY } from '../domain/forecasting.ts';
import { downloadInventoryCsv } from '../utils/csvExport.ts';
import {
  InventoryRiskFilter,
  InventoryToolbar,
} from './inventory/InventoryToolbar.tsx';
import { SortableColumnHeader } from './inventory/SortableColumnHeader.tsx';
import { InventoryTableRow } from './inventory/InventoryTableRow.tsx';

interface InventoryViewProps {
  readonly forecasts: readonly InventoryForecast[];
  readonly clinics: readonly Clinic[];
  readonly onDispense: (forecast: InventoryForecast) => void;
  readonly onRestock: (forecast: InventoryForecast) => void;
  readonly onDispatch: (forecast: InventoryForecast) => void;
  readonly onAddMedicine: () => void;
}

type SortKey = 'risk' | 'name' | 'stock' | 'days' | 'expiry';

function compareForecasts(
  a: InventoryForecast,
  b: InventoryForecast,
  sortKey: SortKey
): number {
  switch (sortKey) {
    case 'risk': {
      const diff = RISK_PRIORITY[a.riskLevel] - RISK_PRIORITY[b.riskLevel];
      if (diff !== 0) {
        return diff;
      }
      return (
        (a.daysOfStockRemaining ?? Number.POSITIVE_INFINITY) -
        (b.daysOfStockRemaining ?? Number.POSITIVE_INFINITY)
      );
    }
    case 'name':
      return a.item.name.localeCompare(b.item.name);
    case 'stock':
      return a.item.currentStock - b.item.currentStock;
    case 'days':
      return (
        (a.daysOfStockRemaining ?? Number.POSITIVE_INFINITY) -
        (b.daysOfStockRemaining ?? Number.POSITIVE_INFINITY)
      );
    case 'expiry':
      return a.daysUntilExpiry - b.daysUntilExpiry;
  }
}

/** Searchable, filterable, sortable clinic inventory ledger with safe CSV export. */
export function InventoryView({
  forecasts,
  clinics,
  onDispense,
  onRestock,
  onDispatch,
  onAddMedicine,
}: InventoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [clinicFilter, setClinicFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<InventoryRiskFilter>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('risk');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const filteredForecasts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = forecasts.filter((f) => {
      if (clinicFilter !== 'ALL' && f.clinic.id !== clinicFilter) {
        return false;
      }
      if (riskFilter === 'URGENT' && f.riskLevel === RiskLevel.HEALTHY) {
        return false;
      }
      if (riskFilter === RiskLevel.HEALTHY && f.riskLevel !== RiskLevel.HEALTHY) {
        return false;
      }
      if (query.length > 0) {
        const haystack =
          `${f.item.name} ${f.item.genericCode} ${f.item.category} ${f.item.lotNumber} ${f.clinic.name} ${f.clinic.region}`.toLowerCase();
        return haystack.includes(query);
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      const diff = compareForecasts(a, b, sortKey);
      return sortAsc ? diff : -diff;
    });
  }, [forecasts, searchQuery, clinicFilter, riskFilter, sortKey, sortAsc]);

  const handleToggleSort = useCallback(
    (nextKey: SortKey) => {
      if (sortKey === nextKey) {
        setSortAsc((prev) => !prev);
      } else {
        setSortKey(nextKey);
        setSortAsc(true);
      }
    },
    [sortKey]
  );

  const handleExportCsv = useCallback(() => {
    downloadInventoryCsv(filteredForecasts);
  }, [filteredForecasts]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || clinicFilter !== 'ALL' || riskFilter !== 'ALL';

  return (
    <section
      aria-labelledby="inventory-table-heading"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <InventoryToolbar
        totalCount={forecasts.length}
        visibleCount={filteredForecasts.length}
        clinics={clinics}
        searchQuery={searchQuery}
        clinicFilter={clinicFilter}
        riskFilter={riskFilter}
        onSearchChange={setSearchQuery}
        onClinicChange={setClinicFilter}
        onRiskFilterChange={setRiskFilter}
        onExportCsv={handleExportCsv}
        onAddMedicine={onAddMedicine}
      />

      {filteredForecasts.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">No matching inventory records</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {hasActiveFilters
              ? 'No medicine records matched your active search or clinic filter criteria.'
              : 'Add your first essential medicine record to begin predictive stockout monitoring.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setClinicFilter('ALL');
                setRiskFilter('ALL');
              }}
              className="min-h-10 px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddMedicine}
              className="min-h-10 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
            >
              Add First Medicine
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <SortableColumnHeader
                  columnKey="name"
                  label="Medicine & Clinic"
                  activeKey={sortKey}
                  ascending={sortAsc}
                  className="py-3 pl-5 pr-3"
                  onSort={handleToggleSort}
                />
                <SortableColumnHeader
                  columnKey="stock"
                  label="On Hand"
                  activeKey={sortKey}
                  ascending={sortAsc}
                  align="right"
                  onSort={handleToggleSort}
                />
                <th scope="col" className="py-3 px-3 text-right">
                  Burn / Day
                </th>
                <SortableColumnHeader
                  columnKey="days"
                  label="Coverage"
                  activeKey={sortKey}
                  ascending={sortAsc}
                  align="right"
                  onSort={handleToggleSort}
                />
                <SortableColumnHeader
                  columnKey="expiry"
                  label="Lot & Expiry"
                  activeKey={sortKey}
                  ascending={sortAsc}
                  onSort={handleToggleSort}
                />
                <SortableColumnHeader
                  columnKey="risk"
                  label="Forecast Status"
                  activeKey={sortKey}
                  ascending={sortAsc}
                  onSort={handleToggleSort}
                />
                <th scope="col" className="py-3 pl-3 pr-5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredForecasts.map((forecast) => (
                <InventoryTableRow
                  key={forecast.item.id}
                  forecast={forecast}
                  onDispense={onDispense}
                  onRestock={onRestock}
                  onDispatch={onDispatch}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
