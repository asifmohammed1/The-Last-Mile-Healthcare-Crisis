import {
  type DispatchStatus,
  type MedicineCategory,
  type PersistedInventoryState,
} from './inventory.ts';

/** Discriminated union of all state mutations supported by inventoryReducer. */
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
