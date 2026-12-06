import {
  AuditEntry,
  DispatchStatus,
  MedicineCategory,
  MedicineInventoryItem,
  PersistedInventoryState,
  ResupplyOrder,
  TransactionType,
} from '../types/inventory.ts';
import { ACCESS_DELAY_PENALTY_DAYS, addDaysIso } from '../domain/forecasting.ts';
import {
  FORECAST_CONFIG,
  STORAGE_CONFIG,
  VALIDATION_LIMITS,
} from '../config/constants.ts';
import { sanitizeTextInput } from '../utils/validation.ts';

export type InventoryAction =
  | {
      readonly type: 'DISPENSE_STOCK';
      readonly itemId: string;
      readonly quantity: number;
      readonly notes: string;
      readonly timestamp: string;
    }
  | {
      readonly type: 'RESTOCK_STOCK';
      readonly itemId: string;
      readonly quantity: number;
      readonly notes: string;
      readonly timestamp: string;
    }
  | {
      readonly type: 'CREATE_DISPATCH';
      readonly itemId: string;
      readonly quantity: number;
      readonly notes: string;
      readonly timestamp: string;
      readonly referenceDate: Date;
    }
  | {
      readonly type: 'ADVANCE_DISPATCH_STATUS';
      readonly orderId: string;
      readonly nextStatus: DispatchStatus;
      readonly timestamp: string;
    }
  | {
      readonly type: 'ADD_MEDICINE_ITEM';
      readonly clinicId: string;
      readonly name: string;
      readonly genericCode: string;
      readonly category: MedicineCategory;
      readonly unit: string;
      readonly currentStock: number;
      readonly avgDailyUsage: number;
      readonly lotNumber: string;
      readonly expiryDate: string;
      readonly coldChainRequired: boolean;
      readonly timestamp: string;
    }
  | {
      readonly type: 'RESET_STATE';
      readonly nextState: PersistedInventoryState;
    };

function createRecordId(prefix: string, timestamp: string, sequence: number): string {
  const digits = timestamp.replace(/[^0-9]/g, '').slice(-8);
  return `${prefix}-${digits}-${sequence}`;
}

function getClinicName(state: PersistedInventoryState, clinicId: string): string {
  return state.clinics.find((clinic) => clinic.id === clinicId)?.name ?? 'Unknown Clinic';
}

function prependAuditEntry(
  existingLog: readonly AuditEntry[],
  entry: Omit<AuditEntry, 'id'>
): readonly AuditEntry[] {
  const fullEntry: AuditEntry = {
    ...entry,
    id: createRecordId('aud', entry.timestamp, existingLog.length + 1),
  };
  return [fullEntry, ...existingLog].slice(0, STORAGE_CONFIG.MAX_AUDIT_ENTRIES);
}

function handleDispenseStock(
  state: PersistedInventoryState,
  action: Extract<InventoryAction, { type: 'DISPENSE_STOCK' }>
): PersistedInventoryState {
  const requestedQty = Math.max(0, Math.floor(action.quantity));
  const target = state.items.find((item) => item.id === action.itemId);
  if (requestedQty <= 0 || !target || target.currentStock <= 0) {
    return state;
  }

  const dispensedQty = Math.min(target.currentStock, requestedQty);
  const cleanNotes =
    sanitizeTextInput(action.notes, VALIDATION_LIMITS.MAX_NOTES_LENGTH) ||
    'Routine outpatient clinic dispensing.';

  const updatedItems = state.items.map((item) => {
    if (item.id !== action.itemId) {
      return item;
    }
    const history = [...item.dailyDispenseHistory];
    if (history.length > 0) {
      history[history.length - 1] += dispensedQty;
    } else {
      history.push(dispensedQty);
    }
    return {
      ...item,
      currentStock: item.currentStock - dispensedQty,
      dailyDispenseHistory: history,
      lastUpdatedAt: action.timestamp,
    };
  });

  return {
    ...state,
    items: updatedItems,
    auditLog: prependAuditEntry(state.auditLog, {
      timestamp: action.timestamp,
      type: TransactionType.DISPENSE,
      clinicName: getClinicName(state, target.clinicId),
      medicineName: target.name,
      quantityDelta: -dispensedQty,
      notes: cleanNotes,
    }),
  };
}

function handleRestockStock(
  state: PersistedInventoryState,
  action: Extract<InventoryAction, { type: 'RESTOCK_STOCK' }>
): PersistedInventoryState {
  const safeQty = Math.max(0, Math.floor(action.quantity));
  const target = state.items.find((item) => item.id === action.itemId);
  if (safeQty <= 0 || !target) {
    return state;
  }

  const cleanNotes =
    sanitizeTextInput(action.notes, VALIDATION_LIMITS.MAX_NOTES_LENGTH) ||
    'Direct clinic restock verified on receipt.';

  const updatedItems = state.items.map((item) =>
    item.id === action.itemId
      ? { ...item, currentStock: item.currentStock + safeQty, lastUpdatedAt: action.timestamp }
      : item
  );

  return {
    ...state,
    items: updatedItems,
    auditLog: prependAuditEntry(state.auditLog, {
      timestamp: action.timestamp,
      type: TransactionType.RESTOCK,
      clinicName: getClinicName(state, target.clinicId),
      medicineName: target.name,
      quantityDelta: safeQty,
      notes: cleanNotes,
    }),
  };
}

function handleCreateDispatch(
  state: PersistedInventoryState,
  action: Extract<InventoryAction, { type: 'CREATE_DISPATCH' }>
): PersistedInventoryState {
  const safeQty = Math.max(0, Math.floor(action.quantity));
  const target = state.items.find((item) => item.id === action.itemId);
  const clinic = target ? state.clinics.find((c) => c.id === target.clinicId) : undefined;
  if (safeQty <= 0 || !target || !clinic) {
    return state;
  }

  const leadDays = clinic.baseLeadTimeDays + ACCESS_DELAY_PENALTY_DAYS[clinic.accessCondition];
  const eta = addDaysIso(action.referenceDate, leadDays);
  const cleanNotes =
    sanitizeTextInput(action.notes, VALIDATION_LIMITS.MAX_NOTES_LENGTH) ||
    `Preventive replenishment order (${leadDays}d estimated transit).`;

  const newOrder: ResupplyOrder = {
    id: createRecordId('ord', action.timestamp, state.orders.length + 1),
    itemId: target.id,
    clinicId: clinic.id,
    medicineName: target.name,
    unit: target.unit,
    quantity: safeQty,
    status: DispatchStatus.REQUESTED,
    createdAt: action.referenceDate.toISOString().slice(0, 10),
    estimatedArrivalDate: eta,
    notes: cleanNotes,
  };

  return {
    ...state,
    orders: [newOrder, ...state.orders],
    auditLog: prependAuditEntry(state.auditLog, {
      timestamp: action.timestamp,
      type: TransactionType.DISPATCH_CREATED,
      clinicName: clinic.name,
      medicineName: target.name,
      quantityDelta: safeQty,
      notes: `${cleanNotes} (ETA ${eta})`,
    }),
  };
}

function handleAdvanceDispatchStatus(
  state: PersistedInventoryState,
  action: Extract<InventoryAction, { type: 'ADVANCE_DISPATCH_STATUS' }>
): PersistedInventoryState {
  const targetOrder = state.orders.find((order) => order.id === action.orderId);
  if (!targetOrder || targetOrder.status === DispatchStatus.DELIVERED) {
    return state;
  }

  const isDelivering = action.nextStatus === DispatchStatus.DELIVERED;
  const updatedOrders = state.orders.map((order) =>
    order.id === action.orderId
      ? {
          ...order,
          status: action.nextStatus,
          deliveredAt: isDelivering ? action.timestamp : order.deliveredAt,
        }
      : order
  );

  if (!isDelivering) {
    return { ...state, orders: updatedOrders };
  }

  const updatedItems = state.items.map((item) =>
    item.id === targetOrder.itemId
      ? {
          ...item,
          currentStock: item.currentStock + targetOrder.quantity,
          lastUpdatedAt: action.timestamp,
        }
      : item
  );

  return {
    ...state,
    items: updatedItems,
    orders: updatedOrders,
    auditLog: prependAuditEntry(state.auditLog, {
      timestamp: action.timestamp,
      type: TransactionType.DISPATCH_DELIVERED,
      clinicName: getClinicName(state, targetOrder.clinicId),
      medicineName: targetOrder.medicineName,
      quantityDelta: targetOrder.quantity,
      notes: `Resupply order ${targetOrder.id} delivered and verified at clinic.`,
    }),
  };
}

function handleAddMedicineItem(
  state: PersistedInventoryState,
  action: Extract<InventoryAction, { type: 'ADD_MEDICINE_ITEM' }>
): PersistedInventoryState {
  const clinic = state.clinics.find((c) => c.id === action.clinicId);
  if (!clinic) {
    return state;
  }

  const cleanName = sanitizeTextInput(action.name, VALIDATION_LIMITS.MAX_MEDICINE_NAME_LENGTH);
  const cleanCode = sanitizeTextInput(
    action.genericCode,
    VALIDATION_LIMITS.MAX_GENERIC_CODE_LENGTH
  );
  const cleanUnit = sanitizeTextInput(action.unit, VALIDATION_LIMITS.MAX_UNIT_LENGTH);
  const cleanLot = sanitizeTextInput(action.lotNumber, VALIDATION_LIMITS.MAX_LOT_NUMBER_LENGTH);
  const safeStock = Math.max(0, Math.floor(action.currentStock));
  const safeDaily = Math.max(0, Math.floor(action.avgDailyUsage));

  const newItem: MedicineInventoryItem = {
    id: createRecordId('inv', action.timestamp, state.items.length + 1),
    clinicId: clinic.id,
    name: cleanName,
    genericCode: cleanCode,
    category: action.category,
    unit: cleanUnit,
    currentStock: safeStock,
    coldChainRequired: action.coldChainRequired,
    lotNumber: cleanLot,
    expiryDate: action.expiryDate,
    dailyDispenseHistory: Array.from(
      { length: FORECAST_CONFIG.DEFAULT_HISTORY_DAYS },
      () => safeDaily
    ),
    lastUpdatedAt: action.timestamp,
  };

  return {
    ...state,
    items: [newItem, ...state.items],
    auditLog: prependAuditEntry(state.auditLog, {
      timestamp: action.timestamp,
      type: TransactionType.ITEM_ADDED,
      clinicName: clinic.name,
      medicineName: cleanName,
      quantityDelta: safeStock,
      notes: `New essential medicine SKU added (Lot ${cleanLot}, Exp ${action.expiryDate}).`,
    }),
  };
}

/** Pure, deterministic state reducer delegating each mutation to a focused handler. */
export function inventoryReducer(
  state: PersistedInventoryState,
  action: InventoryAction
): PersistedInventoryState {
  switch (action.type) {
    case 'RESET_STATE':
      return action.nextState;
    case 'DISPENSE_STOCK':
      return handleDispenseStock(state, action);
    case 'RESTOCK_STOCK':
      return handleRestockStock(state, action);
    case 'CREATE_DISPATCH':
      return handleCreateDispatch(state, action);
    case 'ADVANCE_DISPATCH_STATUS':
      return handleAdvanceDispatchStatus(state, action);
    case 'ADD_MEDICINE_ITEM':
      return handleAddMedicineItem(state, action);
  }
}
