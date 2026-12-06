import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import {
  DispatchStatus,
  InventoryForecast,
  MedicineCategory,
  PersistedInventoryState,
  ScenarioParameters,
} from '../types/inventory.ts';
import {
  forecastInventoryItem,
  NetworkSummaryMetrics,
  RISK_PRIORITY,
  summarizeNetworkHealth,
} from '../domain/forecasting.ts';
import { createSeedState } from '../data/seedData.ts';
import { STORAGE_CONFIG, UI_CONFIG } from '../config/constants.ts';
import { isValidPersistedState, safeParsePersistedJson } from '../utils/validation.ts';
import { inventoryReducer } from './inventoryReducer.ts';

function loadInitialState(): PersistedInventoryState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_CONFIG.KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = safeParsePersistedJson(raw);
    if (isValidPersistedState(parsed)) {
      return parsed;
    }
    window.localStorage.removeItem(STORAGE_CONFIG.KEY);
    return createSeedState();
  } catch {
    return createSeedState();
  }
}

export interface AddMedicinePayload {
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
 * Primary state hook managing MedReach inventory, predictive analytics memoization,
 * safe localStorage persistence, and polite screen-reader status notifications.
 */
export function useInventoryStore(): InventoryStoreResult {
  const [state, dispatch] = useReducer(inventoryReducer, undefined, loadInitialState);
  const [scenario, setScenario] = useState<ScenarioParameters>({
    extraDelayDays: 0,
    demandSurgePercent: 0,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CONFIG.KEY, JSON.stringify(state));
    } catch {
      // Storage quota or private browsing restriction; state remains live in memory
    }
  }, [state]);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setToastMessage(null), UI_CONFIG.TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const clinicLookup = useMemo(() => {
    const map = new Map(state.clinics.map((clinic) => [clinic.id, clinic]));
    return map;
  }, [state.clinics]);

  const forecasts = useMemo<readonly InventoryForecast[]>(() => {
    const referenceDate = new Date();
    const computed: InventoryForecast[] = [];

    for (const item of state.items) {
      const clinic = clinicLookup.get(item.clinicId);
      if (!clinic) {
        continue;
      }
      computed.push(forecastInventoryItem(item, clinic, state.orders, scenario, referenceDate));
    }

    computed.sort((a, b) => {
      const riskDiff = RISK_PRIORITY[a.riskLevel] - RISK_PRIORITY[b.riskLevel];
      if (riskDiff !== 0) {
        return riskDiff;
      }
      const daysA = a.daysOfStockRemaining ?? Number.POSITIVE_INFINITY;
      const daysB = b.daysOfStockRemaining ?? Number.POSITIVE_INFINITY;
      return daysA - daysB;
    });

    return computed;
  }, [state.items, state.orders, clinicLookup, scenario]);

  const summary = useMemo(
    () => summarizeNetworkHealth(forecasts, state.orders),
    [forecasts, state.orders]
  );

  const dispenseStock = useCallback((itemId: string, quantity: number, notes: string) => {
    dispatch({
      type: 'DISPENSE_STOCK',
      itemId,
      quantity,
      notes,
      timestamp: new Date().toISOString(),
    });
    setToastMessage(`Logged ${quantity} units dispensed and updated stockout forecast.`);
  }, []);

  const restockStock = useCallback((itemId: string, quantity: number, notes: string) => {
    dispatch({
      type: 'RESTOCK_STOCK',
      itemId,
      quantity,
      notes,
      timestamp: new Date().toISOString(),
    });
    setToastMessage(`Added ${quantity} restocked units to clinic inventory.`);
  }, []);

  const createDispatch = useCallback((itemId: string, quantity: number, notes: string) => {
    const now = new Date();
    dispatch({
      type: 'CREATE_DISPATCH',
      itemId,
      quantity,
      notes,
      timestamp: now.toISOString(),
      referenceDate: now,
    });
    setToastMessage(`Resupply dispatch requested for ${quantity} units.`);
  }, []);

  const advanceDispatchStatus = useCallback((orderId: string, nextStatus: DispatchStatus) => {
    dispatch({
      type: 'ADVANCE_DISPATCH_STATUS',
      orderId,
      nextStatus,
      timestamp: new Date().toISOString(),
    });
    setToastMessage(
      nextStatus === DispatchStatus.DELIVERED
        ? 'Delivery confirmed. Clinic stock count has been automatically replenished.'
        : 'Dispatch status updated to In Transit.'
    );
  }, []);

  const addMedicineItem = useCallback((payload: AddMedicinePayload) => {
    dispatch({
      type: 'ADD_MEDICINE_ITEM',
      ...payload,
      timestamp: new Date().toISOString(),
    });
    setToastMessage(`Added ${payload.name} to real-time clinic inventory.`);
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState(new Date());
    dispatch({ type: 'RESET_STATE', nextState: fresh });
    setScenario({ extraDelayDays: 0, demandSurgePercent: 0 });
    setToastMessage('Inventory and dispatches reset to default baseline.');
  }, []);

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
