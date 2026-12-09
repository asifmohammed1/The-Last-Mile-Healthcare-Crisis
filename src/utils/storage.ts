import { type PersistedInventoryState } from '../types/inventory.ts';
import { STORAGE_CONFIG } from '../config/constants.ts';
import { isValidPersistedState, safeParsePersistedJson } from './stateSchema.ts';

/** Minimal key-value storage contract enabling deterministic unit testing. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

/**
 * Loads and runtime-validates persisted clinic inventory state.
 * Clears corrupted or schema-mismatched payloads automatically.
 */
export function loadPersistedInventory(
  storage: KeyValueStorage | null = getBrowserStorage()
): PersistedInventoryState | null {
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(STORAGE_CONFIG.KEY);
    if (!raw) {
      return null;
    }
    const parsed = safeParsePersistedJson(raw);
    if (isValidPersistedState(parsed)) {
      return parsed;
    }
    storage.removeItem(STORAGE_CONFIG.KEY);
    return null;
  } catch {
    return null;
  }
}

/**
 * Persists clinic inventory state safely, returning true on success and false if
 * storage is unavailable or quota-constrained.
 */
export function savePersistedInventory(
  state: PersistedInventoryState,
  storage: KeyValueStorage | null = getBrowserStorage()
): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(STORAGE_CONFIG.KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
