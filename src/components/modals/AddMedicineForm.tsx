import { FormEvent, useState } from 'react';
import { Clinic, MedicineCategory } from '../../types/inventory.ts';
import { AddMedicinePayload } from '../../hooks/useInventoryStore.ts';
import { addDaysIso } from '../../domain/forecasting.ts';
import { VALIDATION_LIMITS } from '../../config/constants.ts';
import {
  isMedicineCategory,
  NewMedicineDraft,
  parseBoundedInteger,
  sanitizeTextInput,
  validateNewMedicineDraft,
} from '../../utils/validation.ts';
import { FormField } from './FormField.tsx';

interface AddMedicineFormProps {
  readonly clinics: readonly Clinic[];
  readonly onSubmit: (payload: AddMedicinePayload) => void;
  readonly onCancel: () => void;
}

const INPUT_CLASS =
  'w-full min-h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md';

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
            className={INPUT_CLASS}
          >
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.region}) — {c.coldChainCapable ? 'Cold-Chain 2-8°C' : 'Ambient Only'}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id="med-name"
          label="Essential Medicine Name & Strength"
          error={errors.name}
          className="sm:col-span-2"
        >
          <input
            id="med-name"
            type="text"
            required
            value={draft.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Azithromycin 500mg Tablets"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'med-name-error' : undefined}
            className={INPUT_CLASS}
          />
        </FormField>

        <FormField id="med-code" label="WHO / ATC Code" error={errors.genericCode}>
          <input
            id="med-code"
            type="text"
            required
            value={draft.genericCode}
            onChange={(e) => updateField('genericCode', e.target.value)}
            placeholder="WHO-J01FA10"
            aria-invalid={Boolean(errors.genericCode)}
            aria-describedby={errors.genericCode ? 'med-code-error' : undefined}
            className={INPUT_CLASS}
          />
        </FormField>

        <FormField id="med-category" label="Therapeutic Category">
          <select
            id="med-category"
            value={draft.category}
            onChange={(e) => {
              if (isMedicineCategory(e.target.value)) {
                updateField('category', e.target.value);
              }
            }}
            className={INPUT_CLASS}
          >
            {Object.values(MedicineCategory).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="med-stock" label="Initial Stock Count" error={errors.currentStock}>
          <input
            id="med-stock"
            type="number"
            min={0}
            max={VALIDATION_LIMITS.MAX_STOCK_QUANTITY}
            required
            value={draft.currentStock}
            onChange={(e) => updateField('currentStock', e.target.value)}
            aria-invalid={Boolean(errors.currentStock)}
            aria-describedby={errors.currentStock ? 'med-stock-error' : undefined}
            className={`${INPUT_CLASS} font-mono`}
          />
        </FormField>

        <FormField id="med-unit" label="Dispensing Unit" error={errors.unit}>
          <input
            id="med-unit"
            type="text"
            required
            value={draft.unit}
            onChange={(e) => updateField('unit', e.target.value)}
            placeholder="packs, vials, sachets"
            aria-invalid={Boolean(errors.unit)}
            aria-describedby={errors.unit ? 'med-unit-error' : undefined}
            className={INPUT_CLASS}
          />
        </FormField>

        <FormField id="med-daily" label="Baseline Daily Usage" error={errors.avgDailyUsage}>
          <input
            id="med-daily"
            type="number"
            min={0}
            max={VALIDATION_LIMITS.MAX_DAILY_USAGE}
            required
            value={draft.avgDailyUsage}
            onChange={(e) => updateField('avgDailyUsage', e.target.value)}
            aria-invalid={Boolean(errors.avgDailyUsage)}
            aria-describedby={errors.avgDailyUsage ? 'med-daily-error' : undefined}
            className={`${INPUT_CLASS} font-mono`}
          />
        </FormField>

        <FormField id="med-lot" label="Lot / Batch Number" error={errors.lotNumber}>
          <input
            id="med-lot"
            type="text"
            required
            value={draft.lotNumber}
            onChange={(e) => updateField('lotNumber', e.target.value)}
            placeholder="AZ-2614B"
            aria-invalid={Boolean(errors.lotNumber)}
            aria-describedby={errors.lotNumber ? 'med-lot-error' : undefined}
            className={`${INPUT_CLASS} font-mono`}
          />
        </FormField>

        <FormField id="med-expiry" label="Expiry Date" error={errors.expiryDate}>
          <input
            id="med-expiry"
            type="date"
            required
            value={draft.expiryDate}
            onChange={(e) => updateField('expiryDate', e.target.value)}
            aria-invalid={Boolean(errors.expiryDate)}
            aria-describedby={errors.expiryDate ? 'med-expiry-error' : undefined}
            className={`${INPUT_CLASS} font-mono`}
          />
        </FormField>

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
          Save Medicine SKU
        </button>
      </div>
    </form>
  );
}
