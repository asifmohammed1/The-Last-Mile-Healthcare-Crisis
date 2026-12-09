import { type FormEvent, useState } from 'react';
import {
  type AddMedicinePayload,
  type Clinic,
  MedicineCategory,
} from '../../types/inventory.ts';
import { addDaysIso } from '../../utils/date.ts';
import { VALIDATION_LIMITS } from '../../config/constants.ts';
import {
  isMedicineCategory,
  type NewMedicineDraft,
  parseBoundedInteger,
  sanitizeTextInput,
  validateNewMedicineDraft,
} from '../../utils/validation.ts';
import {
  UI_BUTTON_PRIMARY,
  UI_BUTTON_SECONDARY,
  UI_SELECT_CONTROL,
} from '../ui/styles.ts';
import { FormField, TextInputField } from './FormField.tsx';

interface AddMedicineFormProps {
  readonly clinics: readonly Clinic[];
  readonly onSubmit: (payload: AddMedicinePayload) => void;
  readonly onCancel: () => void;
}

/** Validated form for enrolling a new WHO Essential Medicine SKU at a remote clinic. */
export function AddMedicineForm({ clinics, onSubmit, onCancel }: AddMedicineFormProps) {
  const [draft, setDraft] = useState<NewMedicineDraft>(() => ({
    clinicId: clinics[0]?.id ?? '',
    name: '',
    genericCode: '',
    category: MedicineCategory.ANTIBIOTIC,
    unit: 'packs',
    currentStock: '120',
    avgDailyUsage: '10',
    lotNumber: '',
    expiryDate: addDaysIso(new Date(), VALIDATION_LIMITS.DEFAULT_EXPIRY_OFFSET_DAYS),
    coldChainRequired: false,
  }));
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});

  const updateField = <K extends keyof NewMedicineDraft>(
    key: K,
    value: NewMedicineDraft[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validClinicIds = new Set(clinics.map((c) => c.id));
    const coldChainClinicIds = new Set(
      clinics.filter((c) => c.coldChainCapable).map((c) => c.id)
    );
    const result = validateNewMedicineDraft(draft, validClinicIds, coldChainClinicIds);

    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSubmit({
      clinicId: draft.clinicId,
      name: sanitizeTextInput(draft.name, VALIDATION_LIMITS.MAX_MEDICINE_NAME_LENGTH),
      genericCode: sanitizeTextInput(
        draft.genericCode,
        VALIDATION_LIMITS.MAX_GENERIC_CODE_LENGTH
      ),
      category: draft.category,
      unit: sanitizeTextInput(draft.unit, VALIDATION_LIMITS.MAX_UNIT_LENGTH),
      currentStock:
        parseBoundedInteger(draft.currentStock, 0, VALIDATION_LIMITS.MAX_STOCK_QUANTITY) ?? 0,
      avgDailyUsage:
        parseBoundedInteger(draft.avgDailyUsage, 0, VALIDATION_LIMITS.MAX_DAILY_USAGE) ?? 0,
      lotNumber: sanitizeTextInput(draft.lotNumber, VALIDATION_LIMITS.MAX_LOT_NUMBER_LENGTH),
      expiryDate: draft.expiryDate,
      coldChainRequired: draft.coldChainRequired,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          id="med-clinic"
          label="Remote Clinic"
          error={errors.clinicId}
          className="sm:col-span-2"
        >
          <select
            id="med-clinic"
            value={draft.clinicId}
            onChange={(e) => updateField('clinicId', e.target.value)}
            aria-invalid={Boolean(errors.clinicId)}
            aria-describedby={errors.clinicId ? 'med-clinic-error' : undefined}
            className={UI_SELECT_CONTROL}
          >
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.region}) — {c.coldChainCapable ? 'Cold-Chain 2-8°C' : 'Ambient Only'}
              </option>
            ))}
          </select>
        </FormField>

        <TextInputField
          id="med-name"
          label="Essential Medicine Name & Strength"
          value={draft.name}
          onChange={(v) => updateField('name', v)}
          placeholder="e.g. Azithromycin 500mg Tablets"
          error={errors.name}
          className="sm:col-span-2"
        />

        <TextInputField
          id="med-code"
          label="WHO / ATC Code"
          value={draft.genericCode}
          onChange={(v) => updateField('genericCode', v)}
          placeholder="WHO-J01FA10"
          error={errors.genericCode}
        />

        <FormField id="med-category" label="Therapeutic Category">
          <select
            id="med-category"
            value={draft.category}
            onChange={(e) => {
              if (isMedicineCategory(e.target.value)) {
                updateField('category', e.target.value);
              }
            }}
            className={UI_SELECT_CONTROL}
          >
            {Object.values(MedicineCategory).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </FormField>

        <TextInputField
          id="med-stock"
          label="Initial Stock Count"
          type="number"
          min={0}
          max={VALIDATION_LIMITS.MAX_STOCK_QUANTITY}
          value={draft.currentStock}
          onChange={(v) => updateField('currentStock', v)}
          error={errors.currentStock}
          monospace
        />

        <TextInputField
          id="med-unit"
          label="Dispensing Unit"
          value={draft.unit}
          onChange={(v) => updateField('unit', v)}
          placeholder="packs, vials, sachets"
          error={errors.unit}
        />

        <TextInputField
          id="med-daily"
          label="Baseline Daily Usage"
          type="number"
          min={0}
          max={VALIDATION_LIMITS.MAX_DAILY_USAGE}
          value={draft.avgDailyUsage}
          onChange={(v) => updateField('avgDailyUsage', v)}
          error={errors.avgDailyUsage}
          monospace
        />

        <TextInputField
          id="med-lot"
          label="Lot / Batch Number"
          value={draft.lotNumber}
          onChange={(v) => updateField('lotNumber', v)}
          placeholder="AZ-2614B"
          error={errors.lotNumber}
          monospace
        />

        <TextInputField
          id="med-expiry"
          label="Expiry Date"
          type="date"
          value={draft.expiryDate}
          onChange={(v) => updateField('expiryDate', v)}
          error={errors.expiryDate}
          monospace
        />

        <div className="flex flex-col justify-center pt-4">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.coldChainRequired}
              onChange={(e) => updateField('coldChainRequired', e.target.checked)}
              aria-invalid={Boolean(errors.coldChainRequired)}
              aria-describedby={errors.coldChainRequired ? 'med-coldchain-error' : undefined}
              className="w-4 h-4 accent-teal-700 rounded"
            />
            <span>Requires 2-8°C Cold Chain</span>
          </label>
        </div>

        {errors.coldChainRequired && (
          <p id="med-coldchain-error" className="sm:col-span-2 text-xs text-red-700" role="alert">
            {errors.coldChainRequired}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button type="button" onClick={onCancel} className={UI_BUTTON_SECONDARY}>
          Cancel
        </button>
        <button type="submit" className={UI_BUTTON_PRIMARY}>
          Save Medicine SKU
        </button>
      </div>
    </form>
  );
}
