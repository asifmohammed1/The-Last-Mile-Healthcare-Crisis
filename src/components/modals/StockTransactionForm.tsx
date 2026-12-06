import { FormEvent, useState } from 'react';
import { InventoryForecast } from '../../types/inventory.ts';
import { VALIDATION_LIMITS } from '../../config/constants.ts';
import { parseBoundedInteger, sanitizeTextInput } from '../../utils/validation.ts';
import { formatNumber } from '../../utils/format.ts';
import { FormField } from './FormField.tsx';

export type TransactionMode = 'dispense' | 'restock' | 'dispatch';

interface StockTransactionFormProps {
  readonly initialMode: TransactionMode;
  readonly allowModeSwitch: boolean;
  readonly fixedForecast?: InventoryForecast;
  readonly forecasts: readonly InventoryForecast[];
  readonly onDispense: (itemId: string, quantity: number, notes: string) => void;
  readonly onRestock: (itemId: string, quantity: number, notes: string) => void;
  readonly onCreateDispatch: (itemId: string, quantity: number, notes: string) => void;
  readonly onCancel: () => void;
}

const MODE_OPTIONS: readonly { readonly id: TransactionMode; readonly label: string }[] = [
  { id: 'dispense', label: 'Dispense (-)' },
  { id: 'restock', label: 'Restock (+)' },
  { id: 'dispatch', label: 'Order Resupply' },
];

const SUBMIT_LABEL: Readonly<Record<TransactionMode, string>> = {
  dispense: 'Confirm Dispensing',
  restock: 'Confirm Restock',
  dispatch: 'Submit Dispatch Request',
};

/** Validated form for logging live clinic dispensings, restocks, and resupply dispatches. */
export function StockTransactionForm({
  initialMode,
  allowModeSwitch,
  fixedForecast,
  forecasts,
  onDispense,
  onRestock,
  onCreateDispatch,
  onCancel,
}: StockTransactionFormProps) {
  const [mode, setMode] = useState<TransactionMode>(initialMode);
  const [selectedItemId, setSelectedItemId] = useState<string>(
    fixedForecast?.item.id ?? forecasts[0]?.item.id ?? ''
  );

  const initialQty =
    initialMode === 'dispatch'
      ? String(Math.max(10, fixedForecast?.recommendedOrderQty || 50))
      : initialMode === 'restock'
        ? '100'
        : '10';

  const [quantityStr, setQuantityStr] = useState<string>(initialQty);
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeForecast =
    fixedForecast ?? forecasts.find((f) => f.item.id === selectedItemId) ?? forecasts[0];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!activeForecast) {
      setFormError('Select a medicine record to update.');
      return;
    }

    const maxAllowed =
      mode === 'dispense'
        ? activeForecast.item.currentStock
        : VALIDATION_LIMITS.MAX_STOCK_QUANTITY;

    if (mode === 'dispense' && maxAllowed <= 0) {
      setFormError('This medicine currently has 0 units on shelf and cannot be dispensed.');
      return;
    }

    const parsedQty = parseBoundedInteger(quantityStr, 1, maxAllowed);
    if (parsedQty === null) {
      setFormError(
        mode === 'dispense'
          ? `Enter a whole number between 1 and ${formatNumber(maxAllowed)} available ${activeForecast.item.unit}.`
          : 'Enter a whole number between 1 and 100,000.'
      );
      return;
    }

    const cleanNotes = sanitizeTextInput(notes, VALIDATION_LIMITS.MAX_NOTES_LENGTH);
    if (mode === 'dispense') {
      onDispense(activeForecast.item.id, parsedQty, cleanNotes);
    } else if (mode === 'restock') {
      onRestock(activeForecast.item.id, parsedQty, cleanNotes);
    } else {
      onCreateDispatch(activeForecast.item.id, parsedQty, cleanNotes);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
      {allowModeSwitch && (
        <div
          role="group"
          aria-label="Stock transaction type"
          className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md"
        >
          {MODE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setMode(option.id);
                setFormError(null);
              }}
              aria-pressed={mode === option.id}
              className={`min-h-9 px-2 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                mode === option.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      <FormField id="stock-item-select" label="Clinic & Medicine">
        {allowModeSwitch ? (
          <select
            id="stock-item-select"
            value={selectedItemId}
            onChange={(e) => {
              setSelectedItemId(e.target.value);
              setFormError(null);
            }}
            className="w-full min-h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
          >
            {forecasts.map((f) => (
              <option key={f.item.id} value={f.item.id}>
                {f.item.name} — {f.clinic.name} ({f.item.currentStock} {f.item.unit})
              </option>
            ))}
          </select>
        ) : (
          <div className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-md text-sm">
            <div className="font-medium text-slate-900">{activeForecast?.item.name}</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {activeForecast?.clinic.name} · Current stock:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800">
                {formatNumber(activeForecast?.item.currentStock ?? 0)}{' '}
                {activeForecast?.item.unit}
              </span>
            </div>
          </div>
        )}
      </FormField>

      <FormField
        id="stock-qty-input"
        label={`Quantity (${activeForecast?.item.unit ?? 'units'})`}
        error={formError ?? undefined}
        headerAction={
          mode === 'dispatch' &&
          activeForecast &&
          activeForecast.recommendedOrderQty > 0 ? (
            <button
              type="button"
              onClick={() => setQuantityStr(String(activeForecast.recommendedOrderQty))}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              Use suggested ({formatNumber(activeForecast.recommendedOrderQty)})
            </button>
          ) : undefined
        }
      >
        <input
          id="stock-qty-input"
          type="number"
          min={1}
          max={
            mode === 'dispense'
              ? activeForecast?.item.currentStock ?? 0
              : VALIDATION_LIMITS.MAX_STOCK_QUANTITY
          }
          required
          value={quantityStr}
          onChange={(e) => {
            setQuantityStr(e.target.value);
            setFormError(null);
          }}
          aria-invalid={Boolean(formError)}
          aria-describedby={formError ? 'stock-qty-input-error' : undefined}
          className="w-full min-h-10 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
        />
      </FormField>

      <FormField id="stock-notes-input" label="Verification Notes (optional)">
        <input
          id="stock-notes-input"
          type="text"
          maxLength={VALIDATION_LIMITS.MAX_NOTES_LENGTH}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            mode === 'dispatch'
              ? 'e.g. Priority cold-box dispatch before monsoon peak'
              : 'e.g. Verified against outpatient pharmacy tally'
          }
          className="w-full min-h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
        />
      </FormField>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-10 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="min-h-10 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
        >
          {SUBMIT_LABEL[mode]}
        </button>
      </div>
    </form>
  );
}
