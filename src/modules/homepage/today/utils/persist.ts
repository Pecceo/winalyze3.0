// File: src/modules/homepage/today/utils/persist.ts
// Descrizione: Helper minimale per salvare/caricare JSON su storage asincrono.
// Responsabilità: Fornire get/set JSON safe con fallback se lo storage non è disponibile.

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

type StorageLike = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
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
  };
})();

let storage: StorageLike | null = null;
let storageInit: Promise<StorageLike> | null = null;
let hasLoggedFallbackStorage = false;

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

export async function persistSet<T>(key: string, value: T): Promise<void> {
  await runBestEffort(
    async () => {
      const resolvedStorage = await resolveStorage();
      await resolvedStorage.setItem(key, JSON.stringify({ v: value, ts: Date.now() }));
    },
    (error) => {
      logger.warn('homepage.today.persist.write_failed', { error, key });
    },
  );
}

export async function persistGet<T>(key: string): Promise<{ v: T; ts: number } | null> {
  return withBestEffortFallback(
    async () => {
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
