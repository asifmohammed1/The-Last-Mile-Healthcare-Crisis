import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  type KeyValueStorage,
  loadPersistedInventory,
  savePersistedInventory,
} from './storage.ts';
import { createSeedState } from '../data/seedData.ts';
import { STORAGE_CONFIG } from '../config/constants.ts';

function createMemoryStorage(): KeyValueStorage & { readonly store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('Persisted Inventory Storage Adapter', () => {
  it('round-trips valid state safely through injected storage', () => {
    const mem = createMemoryStorage();
    const seed = createSeedState(new Date('2026-12-08T00:00:00Z'));

    assert.equal(savePersistedInventory(seed, mem), true);
    const loaded = loadPersistedInventory(mem);
    assert.ok(loaded);
    assert.equal(loaded.clinics.length, seed.clinics.length);
    assert.equal(loaded.items.length, seed.items.length);
  });

  it('purges corrupted or schema-invalid storage entries automatically', () => {
    const mem = createMemoryStorage();
    mem.setItem(STORAGE_CONFIG.KEY, '{"version":999,"corrupted":true}');

    const loaded = loadPersistedInventory(mem);
    assert.equal(loaded, null);
    assert.equal(mem.store.has(STORAGE_CONFIG.KEY), false);
  });

  it('returns null / false gracefully when storage is unavailable or throws', () => {
    const failingStorage: KeyValueStorage = {
      getItem: () => {
        throw new Error('Quota exceeded');
      },
      setItem: () => {
        throw new Error('Quota exceeded');
      },
      removeItem: () => {},
    };
    const seed = createSeedState(new Date('2026-12-08T00:00:00Z'));

    assert.equal(loadPersistedInventory(null), null);
    assert.equal(savePersistedInventory(seed, null), false);
    assert.equal(loadPersistedInventory(failingStorage), null);
    assert.equal(savePersistedInventory(seed, failingStorage), false);
  });
});
