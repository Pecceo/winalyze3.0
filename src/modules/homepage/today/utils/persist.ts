// File: src/modules/homepage/today/utils/persist.ts
// Descrizione: Helper minimale per salvare/caricare JSON su storage asincrono.
// Responsabilità: Fornire get/set JSON safe con fallback se lo storage non è disponibile.

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

type StorageLike = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

// AsyncStorage è opzionale: se fallisce l'import (es. test), usiamo un fallback in-memory.
const fallbackStorage: StorageLike = (() => {
  const mem = new Map<string, string>();
  return {
    async getItem(key: string) {
      return mem.has(key) ? mem.get(key)! : null;
    },
    async setItem(key: string, value: string) {
      mem.set(key, value);
    },
    async removeItem(key: string) { mem.delete(key); },
  };
})();

let storage: StorageLike | null = null;
let storageInit: Promise<StorageLike> | null = null;
let hasLoggedFallbackStorage = false;
const pendingWrites = new Map<string, Promise<void>>();
const generations = new Map<string, number>();

export function beginPersistGeneration(key: string): number {
  const generation = (generations.get(key) ?? 0) + 1;
  generations.set(key, generation);
  return generation;
}

// Kept separate from storage resolution so races can be exercised with a
// controlled asynchronous adapter; callers still serialize access per key.
export async function writeGuarded<T>(resolvedStorage: StorageLike, key: string, value: T, guard?: { generation: number; signal?: AbortSignal }): Promise<void> {
  const valid = () => !guard || (generations.get(key) === guard.generation && !guard.signal?.aborted);
  if (!valid()) return;
  const previousValue = await resolvedStorage.getItem(key);
  if (!valid()) return;
  await resolvedStorage.setItem(key, JSON.stringify({ v: value, ts: Date.now() }));
  if (!valid()) {
    if (previousValue === null) await resolvedStorage.removeItem(key);
    else await resolvedStorage.setItem(key, previousValue);
  }
}

async function resolveStorage(): Promise<StorageLike> {
  if (storage) return storage;
  if (!storageInit) {
    storageInit = (async () => {
      const module = await withBestEffortFallback<
        typeof import('@react-native-async-storage/async-storage') | null
      >(() => import('@react-native-async-storage/async-storage'), {
        fallback: null,
        onFailure: (error) => {
          if (hasLoggedFallbackStorage) return;
          hasLoggedFallbackStorage = true;
          logger.warn('homepage.today.persist.storage_fallback', { error });
        },
      });
      if (module?.default) {
        storage = module.default;
        return module.default;
      }
      storage = fallbackStorage;
      return fallbackStorage;
    })();
  }
  return storageInit;
}

export async function persistSet<T>(key: string, value: T, guard?: { generation: number; signal?: AbortSignal }): Promise<void> {
  const previous = pendingWrites.get(key) ?? Promise.resolve();
  const write = previous.then(() => runBestEffort(
    async () => {
      const resolvedStorage = await resolveStorage();
      await writeGuarded(resolvedStorage, key, value, guard);
    },
    (error) => {
      logger.warn('homepage.today.persist.write_failed', { error, key });
    },
  ));
  pendingWrites.set(key, write);
  try { await write; } finally { if (pendingWrites.get(key) === write) pendingWrites.delete(key); }
}

export async function persistGet<T>(key: string): Promise<{ v: T; ts: number } | null> {
  return withBestEffortFallback(
    async () => {
      await pendingWrites.get(key);
      const resolvedStorage = await resolveStorage();
      const raw = await resolvedStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { v: T; ts: number };
      return parsed;
    },
    {
      fallback: null,
      onFailure: (error) => {
        logger.warn('homepage.today.persist.read_failed', { error, key });
      },
    },
  );
}
