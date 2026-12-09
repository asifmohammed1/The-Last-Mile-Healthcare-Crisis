import { CheckCircle2, Truck } from 'lucide-react';
import { DispatchStatus, type ResupplyOrder } from '../../types/inventory.ts';
import {
  formatNumber,
  formatShortDate,
  getDispatchStatusLabel,
} from '../../utils/format.ts';

interface DispatchQueueTableProps {
  readonly orders: readonly ResupplyOrder[];
  readonly clinicNameById: ReadonlyMap<string, string>;
  readonly onAdvanceStatus: (orderId: string, nextStatus: DispatchStatus) => void;
}

function DispatchStatusLabel({ status }: { readonly status: DispatchStatus }) {
  if (status === DispatchStatus.DELIVERED) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{getDispatchStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === DispatchStatus.IN_TRANSIT) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
        <Truck className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{getDispatchStatusLabel(status)}</span>
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-amber-700">
      {getDispatchStatusLabel(status)}
    </span>
  );
}

/** Resupply dispatch workflow table with atomic clinic stock delivery confirmation. */
export function DispatchQueueTable({
  orders,
  clinicNameById,
  onAdvanceStatus,
}: DispatchQueueTableProps) {
  return (
    <section
      aria-labelledby="dispatches-heading"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <div className="p-5 border-b border-slate-200">
        <h2 id="dispatches-heading" className="text-base font-semibold text-slate-900">
          Resupply Dispatch Queue
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Confirming delivery automatically increments clinic inventory and logs an audit entry
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="p-10 text-center space-y-1.5">
          <p className="text-sm font-medium text-slate-900">No resupply dispatches logged</p>
          <p className="text-xs text-slate-500">
            Create preventive replenishment orders from Predictive Overview or Clinic Inventory.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th scope="col" className="py-3 pl-5 pr-3">
                  Order &amp; Medicine
                </th>
                <th scope="col" className="py-3 px-3">
                  Destination Clinic
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Quantity
                </th>
                <th scope="col" className="py-3 px-3">
                  ETA
                </th>
                <th scope="col" className="py-3 px-3">
                  Status
                </th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">
                  Workflow Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 pl-5 pr-3">
                    <div className="font-medium text-slate-900">{order.medicineName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono">{order.id}</span> · {order.notes}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-700">
                    {clinicNameById.get(order.clinicId) ?? 'Remote Clinic'}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                    {formatNumber(order.quantity)} {order.unit}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {formatShortDate(order.estimatedArrivalDate)}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <DispatchStatusLabel status={order.status} />
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                    {order.status === DispatchStatus.REQUESTED && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(order.id, DispatchStatus.IN_TRANSIT)}
                        className="min-h-8 px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors cursor-pointer"
                      >
                        Mark In Transit
                      </button>
                    )}
                    {order.status === DispatchStatus.IN_TRANSIT && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(order.id, DispatchStatus.DELIVERED)}
                        className="min-h-8 px-3 py-1 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded transition-colors cursor-pointer"
                      >
                        Confirm Delivery
                      </button>
                    )}
                    {order.status === DispatchStatus.DELIVERED && (
                      <span className="text-xs text-slate-400">Stock Credited</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
