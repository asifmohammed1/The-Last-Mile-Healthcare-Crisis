import { UI_BUTTON_PRIMARY, UI_BUTTON_SUBTLE } from '../ui/styles.ts';

interface InventoryEmptyStateProps {
  readonly hasActiveFilters: boolean;
  readonly onClearFilters: () => void;
  readonly onAddMedicine: () => void;
}

/** Contextual empty state for the clinic inventory ledger. */
export function InventoryEmptyState({
  hasActiveFilters,
  onClearFilters,
  onAddMedicine,
}: InventoryEmptyStateProps) {
  return (
    <div className="p-12 text-center space-y-3">
      <p className="text-sm font-semibold text-slate-900">No matching inventory records</p>
      <p className="text-xs text-slate-500 max-w-sm mx-auto">
        {hasActiveFilters
          ? 'No medicine records matched your active search or clinic filter criteria.'
          : 'Add your first essential medicine record to begin predictive stockout monitoring.'}
      </p>
      {hasActiveFilters ? (
        <button type="button" onClick={onClearFilters} className={UI_BUTTON_SUBTLE}>
          Clear Filters
        </button>
      ) : (
        <button type="button" onClick={onAddMedicine} className={UI_BUTTON_PRIMARY}>
          Add First Medicine
        </button>
      )}
    </div>
  );
}
