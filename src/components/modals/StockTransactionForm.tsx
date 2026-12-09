import { type FormEvent, useState } from 'react';
import { type InventoryForecast } from '../../types/inventory.ts';
import { VALIDATION_LIMITS } from '../../config/constants.ts';
import { parseBoundedInteger, sanitizeTextInput } from '../../utils/validation.ts';
import { formatNumber } from '../../utils/format.ts';
import {
  UI_BUTTON_PRIMARY,
  UI_BUTTON_SECONDARY,
  UI_INPUT_CONTROL,
  UI_SELECT_CONTROL,
} from '../ui/styles.ts';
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

const NOTES_PLACEHOLDER: Readonly<Record<TransactionMode, string>> = {
  dispense: 'e.g. Verified against outpatient pharmacy tally',
  restock: 'e.g. Verified against incoming depot delivery manifest',
  dispatch: 'e.g. Priority cold-box dispatch before monsoon peak',
};

function getInitialQuantity(mode: TransactionMode, forecast?: InventoryForecast): string {
  if (mode === 'dispatch') {
    return String(Math.max(10, forecast?.recommendedOrderQty || 50));
  }
  return mode === 'restock' ? '100' : '10';
}

function getMaxAllowedQuantity(mode: TransactionMode, forecast?: InventoryForecast): number {
  return mode === 'dispense'
    ? forecast?.item.currentStock ?? 0
    : VALIDATION_LIMITS.MAX_STOCK_QUANTITY;
}

function validateQuantityInput(
  mode: TransactionMode,
  quantityStr: string,
  maxAllowed: number,
  forecast: InventoryForecast | undefined
): { readonly quantity: number | null; readonly error: string | null } {
  if (!forecast) {
    return { quantity: null, error: 'Select a medicine record to update.' };
  }
  if (mode === 'dispense' && maxAllowed <= 0) {
    return {
      quantity: null,
      error: 'This medicine currently has 0 units on shelf and cannot be dispensed.',
    };
  }
  const parsed = parseBoundedInteger(quantityStr, 1, maxAllowed);
  if (parsed === null) {
    const error =
      mode === 'dispense'
        ? `Enter a whole number between 1 and ${formatNumber(maxAllowed)} available ${forecast.item.unit}.`
        : 'Enter a whole number between 1 and 100,000.';
    return { quantity: null, error };
  }
  return { quantity: parsed, error: null };
}

interface ModeSwitcherProps {
  readonly mode: TransactionMode;
  readonly onSelect: (nextMode: TransactionMode) => void;
}

function TransactionModeSwitcher({ mode, onSelect }: ModeSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Stock transaction type"
      className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md"
    >
      {MODE_OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onSelect(option.id)}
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
  );
}

interface MedicineTargetFieldProps {
  readonly allowModeSwitch: boolean;
  readonly selectedItemId: string;
  readonly activeForecast: InventoryForecast | undefined;
  readonly forecasts: readonly InventoryForecast[];
  readonly onSelectItem: (itemId: string) => void;
}

function MedicineTargetField({
  allowModeSwitch,
  selectedItemId,
  activeForecast,
  forecasts,
  onSelectItem,
}: MedicineTargetFieldProps) {
  return (
    <FormField id="stock-item-select" label="Clinic & Medicine">
      {allowModeSwitch ? (
        <select
          id="stock-item-select"
          value={selectedItemId}
          onChange={(e) => onSelectItem(e.target.value)}
          className={UI_SELECT_CONTROL}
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
              {formatNumber(activeForecast?.item.currentStock ?? 0)} {activeForecast?.item.unit}
            </span>
          </div>
        </div>
      )}
    </FormField>
  );
}

function resolveActiveForecast(
  fixedForecast: InventoryForecast | undefined,
  forecasts: readonly InventoryForecast[],
  selectedItemId: string
): InventoryForecast | undefined {
  if (fixedForecast) {
    return fixedForecast;
  }
  return forecasts.find((f) => f.item.id === selectedItemId) ?? forecasts[0];
}

interface TransactionQuantityFieldProps {
  readonly mode: TransactionMode;
  readonly unit: string;
  readonly maxAllowed: number;
  readonly suggestedQty: number;
  readonly quantityStr: string;
  readonly formError: string | null;
  readonly onChangeQuantity: (value: string) => void;
}

function TransactionQuantityField({
  mode,
  unit,
  maxAllowed,
  suggestedQty,
  quantityStr,
  formError,
  onChangeQuantity,
}: TransactionQuantityFieldProps) {
  const showSuggestedAction = mode === 'dispatch' && suggestedQty > 0;
  const headerAction = showSuggestedAction ? (
    <button
      type="button"
      onClick={() => onChangeQuantity(String(suggestedQty))}
      className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
    >
      Use suggested ({formatNumber(suggestedQty)})
    </button>
  ) : undefined;

  return (
    <FormField
      id="stock-qty-input"
      label={`Quantity (${unit})`}
      error={formError ?? undefined}
      headerAction={headerAction}
    >
      <input
        id="stock-qty-input"
        type="number"
        min={1}
        max={maxAllowed}
        required
        value={quantityStr}
        onChange={(e) => onChangeQuantity(e.target.value)}
        aria-invalid={Boolean(formError)}
        aria-describedby={formError ? 'stock-qty-input-error' : undefined}
        className={`${UI_INPUT_CONTROL} font-mono`}
      />
    </FormField>
  );
}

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
  const initialSelectedId = fixedForecast ? fixedForecast.item.id : (forecasts[0]?.item.id ?? '');
  const [mode, setMode] = useState<TransactionMode>(initialMode);
  const [selectedItemId, setSelectedItemId] = useState<string>(initialSelectedId);
  const [quantityStr, setQuantityStr] = useState<string>(() =>
    getInitialQuantity(initialMode, fixedForecast)
  );
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeForecast = resolveActiveForecast(fixedForecast, forecasts, selectedItemId);
  const maxAllowed = getMaxAllowedQuantity(mode, activeForecast);

  const handlersByMode: Readonly<
    Record<TransactionMode, (itemId: string, qty: number, cleanNotes: string) => void>
  > = {
    dispense: onDispense,
    restock: onRestock,
    dispatch: onCreateDispatch,
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const { quantity, error } = validateQuantityInput(mode, quantityStr, maxAllowed, activeForecast);
    if (error || quantity === null || !activeForecast) {
      setFormError(error ?? 'Unable to validate transaction.');
      return;
    }
    const cleanNotes = sanitizeTextInput(notes, VALIDATION_LIMITS.MAX_NOTES_LENGTH);
    handlersByMode[mode](activeForecast.item.id, quantity, cleanNotes);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
      {allowModeSwitch && (
        <TransactionModeSwitcher
          mode={mode}
          onSelect={(nextMode) => {
            setMode(nextMode);
            setFormError(null);
          }}
        />
      )}

      <MedicineTargetField
        allowModeSwitch={allowModeSwitch}
        selectedItemId={selectedItemId}
        activeForecast={activeForecast}
        forecasts={forecasts}
        onSelectItem={(itemId) => {
          setSelectedItemId(itemId);
          setFormError(null);
        }}
      />

      <TransactionQuantityField
        mode={mode}
        unit={activeForecast?.item.unit ?? 'units'}
        maxAllowed={maxAllowed}
        suggestedQty={activeForecast?.recommendedOrderQty ?? 0}
        quantityStr={quantityStr}
        formError={formError}
        onChangeQuantity={(value) => {
          setQuantityStr(value);
          setFormError(null);
        }}
      />

      <FormField id="stock-notes-input" label="Verification Notes (optional)">
        <input
          id="stock-notes-input"
          type="text"
          maxLength={VALIDATION_LIMITS.MAX_NOTES_LENGTH}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={NOTES_PLACEHOLDER[mode]}
          className={UI_INPUT_CONTROL}
        />
      </FormField>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button type="button" onClick={onCancel} className={UI_BUTTON_SECONDARY}>
          Cancel
        </button>
        <button type="submit" className={UI_BUTTON_PRIMARY}>
          {SUBMIT_LABEL[mode]}
        </button>
      </div>
    </form>
  );
}
