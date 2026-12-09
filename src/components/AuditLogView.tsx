import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { type AuditEntry, TransactionType } from '../types/inventory.ts';
import { isTransactionType } from '../utils/validation.ts';
import {
  formatNumber,
  formatTimestamp,
  getTransactionTypeLabel,
} from '../utils/format.ts';

interface AuditLogViewProps {
  readonly entries: readonly AuditEntry[];
  readonly onRequestReset: () => void;
}

export function AuditLogView({ entries, onRequestReset }: AuditLogViewProps) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');

  const filteredEntries = useMemo(() => {
    if (typeFilter === 'ALL') {
      return entries;
    }
    return entries.filter((entry) => entry.type === typeFilter);
  }, [entries, typeFilter]);

  const handleFilterChange = (value: string) => {
    if (value === 'ALL' || isTransactionType(value)) {
      setTypeFilter(value);
    }
  };

  return (
    <section
      aria-labelledby="audit-log-heading"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 id="audit-log-heading" className="text-base font-semibold text-slate-900">
            Supply Chain Audit Ledger
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Immutable record of all clinic dispensings, restocks, and verified deliveries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="audit-type-filter" className="sr-only">
            Filter by transaction type
          </label>
          <select
            id="audit-type-filter"
            value={typeFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            className="min-h-10 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
          >
            <option value="ALL">All Events ({entries.length})</option>
            {Object.values(TransactionType).map((txType) => (
              <option key={txType} value={txType}>
                {getTransactionTypeLabel(txType)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRequestReset}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No audit events match the selected filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th scope="col" className="py-3 pl-5 pr-3">
                  Timestamp
                </th>
                <th scope="col" className="py-3 px-3">
                  Event
                </th>
                <th scope="col" className="py-3 px-3">
                  Medicine &amp; Clinic
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Qty Change
                </th>
                <th scope="col" className="py-3 pl-3 pr-5">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pl-5 pr-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                    {getTransactionTypeLabel(entry.type)}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-900">{entry.medicineName}</div>
                    <div className="text-xs text-slate-500">{entry.clinicName}</div>
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                      entry.quantityDelta < 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {entry.quantityDelta > 0 ? '+' : ''}
                    {formatNumber(entry.quantityDelta)}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-xs text-slate-600">{entry.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
