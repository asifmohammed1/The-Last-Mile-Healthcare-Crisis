import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import {
  type AddMedicinePayload,
  DispatchStatus,
  type InventoryForecast,
  type PersistedInventoryState,
  type ScenarioParameters,
} from '../types/inventory.ts';
import {
  forecastInventoryItem,
  type NetworkSummaryMetrics,
  summarizeNetworkHealth,
} from '../domain/forecasting.ts';
import { compareForecasts } from '../domain/inventoryQuery.ts';
import { createSeedState } from '../data/seedData.ts';
import {
  loadPersistedInventory,
  savePersistedInventory,
} from '../utils/storage.ts';
import { inventoryReducer } from './inventoryReducer.ts';
import { useToast } from './useToast.ts';

function initializeInventoryState(): PersistedInventoryState {
  return loadPersistedInventory() ?? createSeedState();
}

export interface InventoryStoreResult {
  readonly state: PersistedInventoryState;
  readonly scenario: ScenarioParameters;
  readonly setScenario: (next: ScenarioParameters) => void;
  readonly forecasts: readonly InventoryForecast[];
  readonly summary: NetworkSummaryMetrics;
  readonly toastMessage: string | null;
  readonly dismissToast: () => void;
  readonly dispenseStock: (itemId: string, quantity: number, notes: string) => void;
  readonly restockStock: (itemId: string, quantity: number, notes: string) => void;
  readonly createDispatch: (itemId: string, quantity: number, notes: string) => void;
  readonly advanceDispatchStatus: (orderId: string, nextStatus: DispatchStatus) => void;
  readonly addMedicineItem: (payload: AddMedicinePayload) => void;
  readonly resetDemoData: () => void;
}

/**
 * Primary state hook orchestrating inventory mutations, memoized predictive
 * forecasts, decoupled storage sync, and accessible status notifications.
 */
export function useInventoryStore(): InventoryStoreResult {
  const [state, dispatch] = useReducer(
    inventoryReducer,
    undefined,
    initializeInventoryState
  );
  const [scenario, setScenario] = useState<ScenarioParameters>({
    extraDelayDays: 0,
    demandSurgePercent: 0,
  });
  const { toastMessage, showToast, dismissToast } = useToast();

  useEffect(() => {
    savePersistedInventory(state);
  }, [state]);

  const clinicLookup = useMemo(
    () => new Map(state.clinics.map((clinic) => [clinic.id, clinic])),
    [state.clinics]
  );

  const forecasts = useMemo<readonly InventoryForecast[]>(() => {
    const referenceDate = new Date();
    const computed: InventoryForecast[] = [];

    for (const item of state.items) {
      const clinic = clinicLookup.get(item.clinicId);
      if (clinic) {
        computed.push(forecastInventoryItem(item, clinic, state.orders, scenario, referenceDate));
      }
    }

    return computed.sort((a, b) => compareForecasts(a, b, 'risk'));
  }, [state.items, state.orders, clinicLookup, scenario]);

  const summary = useMemo(
    () => summarizeNetworkHealth(forecasts, state.orders),
    [forecasts, state.orders]
  );

  const dispenseStock = useCallback(
    (itemId: string, quantity: number, notes: string) => {
      dispatch({
        type: 'DISPENSE_STOCK',
        itemId,
        quantity,
        notes,
        timestamp: new Date().toISOString(),
      });
      showToast(`Logged ${quantity} units dispensed and updated stockout forecast.`);
    },
    [showToast]
  );

  const restockStock = useCallback(
    (itemId: string, quantity: number, notes: string) => {
      dispatch({
        type: 'RESTOCK_STOCK',
        itemId,
        quantity,
        notes,
        timestamp: new Date().toISOString(),
      });
      showToast(`Added ${quantity} restocked units to clinic inventory.`);
    },
    [showToast]
  );

  const createDispatch = useCallback(
    (itemId: string, quantity: number, notes: string) => {
      const now = new Date();
      dispatch({
        type: 'CREATE_DISPATCH',
        itemId,
        quantity,
        notes,
        timestamp: now.toISOString(),
        referenceDate: now,
      });
      showToast(`Resupply dispatch requested for ${quantity} units.`);
    },
    [showToast]
  );

  const advanceDispatchStatus = useCallback(
    (orderId: string, nextStatus: DispatchStatus) => {
      dispatch({
        type: 'ADVANCE_DISPATCH_STATUS',
        orderId,
        nextStatus,
        timestamp: new Date().toISOString(),
      });
      showToast(
        nextStatus === DispatchStatus.DELIVERED
          ? 'Delivery confirmed. Clinic stock count has been automatically replenished.'
          : 'Dispatch status updated to In Transit.'
      );
    },
    [showToast]
  );

  const addMedicineItem = useCallback(
    (payload: AddMedicinePayload) => {
      dispatch({
        type: 'ADD_MEDICINE_ITEM',
        ...payload,
        timestamp: new Date().toISOString(),
      });
      showToast(`Added ${payload.name} to real-time clinic inventory.`);
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    dispatch({ type: 'RESET_STATE', nextState: createSeedState(new Date()) });
    setScenario({ extraDelayDays: 0, demandSurgePercent: 0 });
    showToast('Inventory and dispatches reset to default baseline.');
  }, [showToast]);

  return {
    state,
    scenario,
    setScenario,
    forecasts,
    summary,
    toastMessage,
    dismissToast,
    dispenseStock,
    restockStock,
    createDispatch,
    advanceDispatchStatus,
    addMedicineItem,
    resetDemoData,
  };
}
