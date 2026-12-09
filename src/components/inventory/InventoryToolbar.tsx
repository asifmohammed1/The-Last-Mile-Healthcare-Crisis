import { Download, Plus, Search } from 'lucide-react';
import { type Clinic, RiskLevel } from '../../types/inventory.ts';
import type { InventoryRiskFilter } from '../../domain/inventoryQuery.ts';
import { UI_SELECT_CONTROL } from '../ui/styles.ts';

export type { InventoryRiskFilter } from '../../domain/inventoryQuery.ts';

interface InventoryToolbarProps {
  readonly totalCount: number;
  readonly visibleCount: number;
  readonly clinics: readonly Clinic[];
  readonly searchQuery: string;
  readonly clinicFilter: string;
  readonly riskFilter: InventoryRiskFilter;
  readonly onSearchChange: (value: string) => void;
  readonly onClinicChange: (clinicId: string) => void;
  readonly onRiskFilterChange: (next: InventoryRiskFilter) => void;
  readonly onExportCsv: () => void;
  readonly onAddMedicine: () => void;
}

const RISK_FILTER_OPTIONS: readonly { readonly id: InventoryRiskFilter; readonly label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'URGENT', label: 'At Risk' },
  { id: RiskLevel.HEALTHY, label: 'Healthy' },
];

/** Search, clinic selector, risk filter segmented buttons, and export/add toolbar. */
export function InventoryToolbar({
  totalCount,
  visibleCount,
  clinics,
  searchQuery,
  clinicFilter,
  riskFilter,
  onSearchChange,
  onClinicChange,
  onRiskFilterChange,
  onExportCsv,
  onAddMedicine,
}: InventoryToolbarProps) {
  return (
    <div className="p-5 border-b border-slate-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 id="inventory-table-heading" className="text-base font-semibold text-slate-900">
            Real-Time Essential Medicine Ledger
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Showing {visibleCount} of {totalCount} tracked clinic SKUs · FEFO expiry &amp;
            cold-chain monitored
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onAddMedicine}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Medicine</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="inventory-search" className="sr-only">
            Search medicine, WHO code, lot number, or clinic
          </label>
          <input
            id="inventory-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search medicine, WHO code, lot, or clinic..."
            className="w-full min-h-10 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md placeholder:text-slate-400"
          />
        </div>

        <div className="w-full md:w-56">
          <label htmlFor="inventory-clinic-filter" className="sr-only">
            Filter by clinic
          </label>
          <select
            id="inventory-clinic-filter"
            value={clinicFilter}
            onChange={(e) => onClinicChange(e.target.value)}
            className={UI_SELECT_CONTROL}
          >
            <option value="ALL">All Clinics ({clinics.length})</option>
            {clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.id}>
                {clinic.name}
              </option>
            ))}
          </select>
        </div>

        <div
          role="group"
          aria-label="Filter by stock status"
          className="inline-flex items-center p-1 bg-slate-100 rounded-md shrink-0"
        >
          {RISK_FILTER_OPTIONS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onRiskFilterChange(tab.id)}
              aria-pressed={riskFilter === tab.id}
              className={`min-h-8 px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                riskFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
