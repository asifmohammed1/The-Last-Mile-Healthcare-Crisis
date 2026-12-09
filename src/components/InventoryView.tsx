import { useCallback, useMemo, useState } from 'react';
import { type Clinic, type InventoryForecast } from '../types/inventory.ts';
import {
  filterAndSortForecasts,
  type InventoryRiskFilter,
  type InventorySortKey,
} from '../domain/inventoryQuery.ts';
import { downloadInventoryCsv } from '../utils/csvExport.ts';
import { InventoryToolbar } from './inventory/InventoryToolbar.tsx';
import { SortableColumnHeader } from './inventory/SortableColumnHeader.tsx';
import { InventoryTableRow } from './inventory/InventoryTableRow.tsx';
import { InventoryEmptyState } from './inventory/InventoryEmptyState.tsx';

interface InventoryViewProps {
  readonly forecasts: readonly InventoryForecast[];
  readonly clinics: readonly Clinic[];
  readonly onDispense: (forecast: InventoryForecast) => void;
  readonly onRestock: (forecast: InventoryForecast) => void;
  readonly onDispatch: (forecast: InventoryForecast) => void;
  readonly onAddMedicine: () => void;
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
  const [sortKey, setSortKey] = useState<InventorySortKey>('risk');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const filteredForecasts = useMemo(
    () =>
      filterAndSortForecasts(forecasts, {
        searchQuery,
        clinicId: clinicFilter,
        riskFilter,
        sortKey,
        ascending: sortAsc,
      }),
    [forecasts, searchQuery, clinicFilter, riskFilter, sortKey, sortAsc]
  );

  const handleToggleSort = useCallback(
    (nextKey: InventorySortKey) => {
      if (sortKey === nextKey) {
        setSortAsc((prev) => !prev);
      } else {
        setSortKey(nextKey);
        setSortAsc(true);
      }
    },
    [sortKey]
  );

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setClinicFilter('ALL');
    setRiskFilter('ALL');
  }, []);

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
        <InventoryEmptyState
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          onAddMedicine={onAddMedicine}
        />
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
