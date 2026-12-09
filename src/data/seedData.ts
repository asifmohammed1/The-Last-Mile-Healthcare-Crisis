import {
  type AuditEntry,
  DispatchStatus,
  type PersistedInventoryState,
  type ResupplyOrder,
  TransactionType,
} from '../types/inventory.ts';
import { addDaysIso } from '../utils/date.ts';
import { CLINIC_IDS, SEED_CLINICS } from './clinicsSeed.ts';
import { createSeedInventoryItems } from './inventorySeed.ts';

function createSeedOrders(referenceDate: Date): readonly ResupplyOrder[] {
  return [
    {
      id: 'ord-101',
      itemId: 'inv-05',
      clinicId: CLINIC_IDS.RIVERBEND,
      medicineName: 'Amoxicillin 500mg Dispersible',
      unit: 'packs',
      quantity: 480,
      status: DispatchStatus.IN_TRANSIT,
      createdAt: addDaysIso(referenceDate, -3),
      estimatedArrivalDate: addDaysIso(referenceDate, 2),
      notes: 'Emergency cold-weather air drop dispatched from Regional Medical Depot.',
    },
    {
      id: 'ord-102',
      itemId: 'inv-03',
      clinicId: CLINIC_IDS.HIGHLAND,
      medicineName: 'Oxytocin 10 IU/mL Injection',
      unit: 'ampoules',
      quantity: 160,
      status: DispatchStatus.REQUESTED,
      createdAt: addDaysIso(referenceDate, -1),
      estimatedArrivalDate: addDaysIso(referenceDate, 6),
      notes: 'Solar cold-box requested for maternal delivery ward replenishment.',
    },
  ];
}

function createSeedAuditLog(isoNow: string): readonly AuditEntry[] {
  return [
    {
      id: 'aud-01',
      timestamp: isoNow,
      type: TransactionType.DISPATCH_CREATED,
      clinicName: 'Highland Valley Clinic',
      medicineName: 'Oxytocin 10 IU/mL Injection',
      quantityDelta: 160,
      notes: 'Triggered by predictive reorder alert (3.6d coverage < 7d lead time).',
    },
    {
      id: 'aud-02',
      timestamp: isoNow,
      type: TransactionType.DISPENSE,
      clinicName: 'Riverbend Health Outpost',
      medicineName: 'Artemether-Lumefantrine 20/120mg',
      quantityDelta: -21,
      notes: 'Daily outpatient malaria clinic tally logged by Nurse Mateo Cruz.',
    },
    {
      id: 'aud-03',
      timestamp: isoNow,
      type: TransactionType.DISPATCH_CREATED,
      clinicName: 'Riverbend Health Outpost',
      medicineName: 'Amoxicillin 500mg Dispersible',
      quantityDelta: 480,
      notes: 'Priority air-drop resupply scheduled following stockout alert.',
    },
  ];
}

/**
 * Generates realistic, clinically grounded last-mile healthcare supply chain data
 * anchored dynamically to the reference date so expiry and stockout forecasts are always current.
 */
export function createSeedState(referenceDate: Date = new Date()): PersistedInventoryState {
  const isoNow = referenceDate.toISOString();
  return {
    version: 1,
    clinics: SEED_CLINICS,
    items: createSeedInventoryItems(referenceDate),
    orders: createSeedOrders(referenceDate),
    auditLog: createSeedAuditLog(isoNow),
  };
}
