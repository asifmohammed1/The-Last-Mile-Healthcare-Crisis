import { useMemo } from 'react';
import {
  type Clinic,
  type DispatchStatus,
  type InventoryForecast,
  type ResupplyOrder,
  RiskLevel,
} from '../types/inventory.ts';
import { ClinicNetworkGrid } from './dispatch/ClinicNetworkGrid.tsx';
import { DispatchQueueTable } from './dispatch/DispatchQueueTable.tsx';

interface DispatchViewProps {
  readonly clinics: readonly Clinic[];
  readonly forecasts: readonly InventoryForecast[];
  readonly orders: readonly ResupplyOrder[];
  readonly onAdvanceStatus: (orderId: string, nextStatus: DispatchStatus) => void;
}

/** Composes the remote clinic network overview and resupply dispatch fulfillment table. */
export function DispatchView({
  clinics,
  forecasts,
  orders,
  onAdvanceStatus,
}: DispatchViewProps) {
  const clinicNameById = useMemo(
    () => new Map(clinics.map((clinic) => [clinic.id, clinic.name])),
    [clinics]
  );

  const urgentCountByClinicId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const forecast of forecasts) {
      if (forecast.riskLevel !== RiskLevel.HEALTHY) {
        counts.set(forecast.clinic.id, (counts.get(forecast.clinic.id) ?? 0) + 1);
      }
    }
    return counts;
  }, [forecasts]);

  return (
    <div className="space-y-6">
      <ClinicNetworkGrid clinics={clinics} urgentCountByClinicId={urgentCountByClinicId} />
      <DispatchQueueTable
        orders={orders}
        clinicNameById={clinicNameById}
        onAdvanceStatus={onAdvanceStatus}
      />
    </div>
  );
}
