// File: src/modules/homepage/today/utils/persist.ts
// Descrizione: Helper minimale per salvare/caricare JSON su storage asincrono.
// Responsabilità: Fornire get/set JSON safe con fallback se lo storage non è disponibile.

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

async function resolveStorage(): Promise<StorageLike> {
  if (storage) return storage;
  if (!storageInit) {
    storageInit = (async () => {
      try {
        const mod = await import('@react-native-async-storage/async-storage');
        if (mod.default) {
          storage = mod.default;
          return mod.default;
        }
      } catch {
        // fallback
      }
      storage = fallbackStorage;
      return fallbackStorage;
    })();
  }
  return storageInit;
}

export async function persistSet<T>(key: string, value: T): Promise<void> {
  try {
    const s = await resolveStorage();
    await s.setItem(key, JSON.stringify({ v: value, ts: Date.now() }));
  } catch {
    // noop
  }
}

export async function persistGet<T>(key: string): Promise<{ v: T; ts: number } | null> {
  try {
    const s = await resolveStorage();
    const raw = await s.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v: T; ts: number };
    return parsed;
  } catch {
    return null;
  }
}
