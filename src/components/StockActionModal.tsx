import { Clinic, InventoryForecast } from '../types/inventory.ts';
import { AddMedicinePayload } from '../hooks/useInventoryStore.ts';
import { ModalShell } from './modals/ModalShell.tsx';
import { AddMedicineForm } from './modals/AddMedicineForm.tsx';
import { StockTransactionForm } from './modals/StockTransactionForm.tsx';

export type ModalRequest =
  | { readonly kind: 'dispense'; readonly forecast: InventoryForecast }
  | { readonly kind: 'restock'; readonly forecast: InventoryForecast }
  | { readonly kind: 'dispatch'; readonly forecast: InventoryForecast }
  | { readonly kind: 'quick-log' }
  | { readonly kind: 'add-medicine' }
  | { readonly kind: 'confirm-reset' };

interface StockActionModalProps {
  readonly request: ModalRequest;
  readonly clinics: readonly Clinic[];
  readonly forecasts: readonly InventoryForecast[];
  readonly onClose: () => void;
  readonly onDispense: (itemId: string, quantity: number, notes: string) => void;
  readonly onRestock: (itemId: string, quantity: number, notes: string) => void;
  readonly onCreateDispatch: (itemId: string, quantity: number, notes: string) => void;
  readonly onAddMedicine: (payload: AddMedicinePayload) => void;
  readonly onConfirmReset: () => void;
}

const TITLE_BY_KIND: Readonly<Record<ModalRequest['kind'], string>> = {
  dispense: 'Record Clinic Dispensing',
  restock: 'Record Direct Restock',
  dispatch: 'Create Resupply Dispatch',
  'quick-log': 'Log Real-Time Stock Update',
  'add-medicine': 'Add Essential Medicine SKU',
  'confirm-reset': 'Reset Demo Inventory Data',
};

/**
 * Orchestrates focused, accessible modal workflows inside the focus-trapped ModalShell.
 */
export function StockActionModal({
  request,
  clinics,
  forecasts,
  onClose,
  onDispense,
  onRestock,
  onCreateDispatch,
  onAddMedicine,
  onConfirmReset,
}: StockActionModalProps) {
  return (
    <ModalShell title={TITLE_BY_KIND[request.kind]} onClose={onClose}>
      {request.kind === 'confirm-reset' && (
        <div className="p-6 space-y-5">
          <p className="text-sm text-slate-600 leading-relaxed">
            This restores all four remote clinics, 12 essential medicines, resupply dispatches,
            and the audit ledger back to their initial baseline state. Any custom entries saved
            in this browser will be cleared.
          </p>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmReset();
                onClose();
              }}
              className="min-h-10 px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
            >
              Reset Baseline Data
            </button>
          </div>
        </div>
      )}

      {request.kind === 'add-medicine' && (
        <AddMedicineForm
          clinics={clinics}
          onCancel={onClose}
          onSubmit={(payload) => {
            onAddMedicine(payload);
            onClose();
          }}
        />
      )}

      {(request.kind === 'dispense' ||
        request.kind === 'restock' ||
        request.kind === 'dispatch' ||
        request.kind === 'quick-log') && (
        <StockTransactionForm
          initialMode={request.kind === 'quick-log' ? 'dispense' : request.kind}
          allowModeSwitch={request.kind === 'quick-log'}
          fixedForecast={request.kind === 'quick-log' ? undefined : request.forecast}
          forecasts={forecasts}
          onCancel={onClose}
          onDispense={(id, qty, notes) => {
            onDispense(id, qty, notes);
            onClose();
          }}
          onRestock={(id, qty, notes) => {
            onRestock(id, qty, notes);
            onClose();
          }}
          onCreateDispatch={(id, qty, notes) => {
            onCreateDispatch(id, qty, notes);
            onClose();
          }}
        />
      )}
    </ModalShell>
  );
}
