// File: src/core/auth/storage.ts
// Descrizione: Adapter di storage per Supabase Auth usando Expo SecureStore.
// Responsabilità: Fornire interfaccia AsyncStorage-like per persistere sessioni in modo sicuro.

import * as SecureStore from 'expo-secure-store';

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

const PREFIX = 'winalyze.auth.';
const VALID_SECURE_STORE_KEY = /^[A-Za-z0-9._-]+$/;
const SECURE_STORE_CHUNK_SIZE = 1800;
const CHUNK_MANIFEST_SUFFIX = '.chunks';
const CHUNK_KEY_SUFFIX = '.chunk.';

function toSecureStoreKey(key: string): string {
  const normalized = String(key ?? '').trim();
  const safeKey = normalized.replace(/[^A-Za-z0-9._-]/g, '_');
  const storageKey = `${PREFIX}${safeKey}`;
  return VALID_SECURE_STORE_KEY.test(storageKey) ? storageKey : PREFIX;
}

type ChunkManifest = {
  count: number;
  version: 1;
};

function getChunkManifestKey(storageKey: string) {
  return `${storageKey}${CHUNK_MANIFEST_SUFFIX}`;
}

function getChunkKey(storageKey: string, index: number) {
  return `${storageKey}${CHUNK_KEY_SUFFIX}${index}`;
}

function splitIntoChunks(value: string) {
  const chunks: string[] = [];
  for (let index = 0; index < value.length; index += SECURE_STORE_CHUNK_SIZE) {
    chunks.push(value.slice(index, index + SECURE_STORE_CHUNK_SIZE));
  }
  return chunks;
}

async function readChunkManifest(storageKey: string): Promise<ChunkManifest | null> {
  const raw = await SecureStore.getItemAsync(getChunkManifestKey(storageKey));
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<ChunkManifest>;
    const count = parsed.count;
    if (parsed.version !== 1 || count === undefined || !Number.isInteger(count) || count < 1) {
      return null;
    }
    return { version: 1, count };
  } catch {
    return null;
  }
}

async function deleteChunkedValue(storageKey: string) {
  const manifest = await readChunkManifest(storageKey);
  if (manifest) {
    await Promise.all(
      Array.from({ length: manifest.count }, (_, index) =>
        SecureStore.deleteItemAsync(getChunkKey(storageKey, index)),
      ),
    );
  }
  await SecureStore.deleteItemAsync(getChunkManifestKey(storageKey));
}

export const SecureAuthStorage = {
  getItem: async (key: string) => {
    return withBestEffortFallback(
      async () => {
        const storageKey = toSecureStoreKey(key);
        const manifest = await readChunkManifest(storageKey);
        if (manifest) {
          const chunks = await Promise.all(
            Array.from({ length: manifest.count }, (_, index) =>
              SecureStore.getItemAsync(getChunkKey(storageKey, index)),
            ),
          );
          if (chunks.some((chunk) => chunk === null)) return null;
          return chunks.join('');
        }

        const value = await SecureStore.getItemAsync(storageKey);
        return value ?? null;
      },
      {
        fallback: null,
        onFailure: (error) => {
          logger.warn('auth.storage.read_failed', { error, key });
        },
      },
    );
  },
  setItem: async (key: string, value: string) => {
    await runBestEffort(
      async () => {
        const storageKey = toSecureStoreKey(key);
        await deleteChunkedValue(storageKey);

        if (value.length <= SECURE_STORE_CHUNK_SIZE) {
          await SecureStore.setItemAsync(storageKey, value, {
            keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
          });
          return;
        }

        const chunks = splitIntoChunks(value);
        await SecureStore.deleteItemAsync(storageKey);
        await Promise.all(
          chunks.map((chunk, index) =>
            SecureStore.setItemAsync(getChunkKey(storageKey, index), chunk, {
              keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
            }),
          ),
        );
        await SecureStore.setItemAsync(
          getChunkManifestKey(storageKey),
          JSON.stringify({ version: 1, count: chunks.length } satisfies ChunkManifest),
          {
            keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
          },
        );
      },
      (error) => {
        logger.warn('auth.storage.write_failed', { error, key });
      },
    );
  },
  removeItem: async (key: string) => {
    await runBestEffort(
      async () => {
        const storageKey = toSecureStoreKey(key);
        await deleteChunkedValue(storageKey);
        await SecureStore.deleteItemAsync(storageKey);
      },
      (error) => {
        logger.warn('auth.storage.delete_failed', { error, key });
      },
    );
  },
};

export type AsyncStorageLike = typeof SecureAuthStorage;
