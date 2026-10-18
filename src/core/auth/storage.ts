// File: src/core/auth/storage.ts
// Descrizione: Adapter di storage per Supabase Auth usando Expo SecureStore.
// Responsabilità: Fornire interfaccia AsyncStorage-like per persistere sessioni in modo sicuro.

import * as SecureStore from 'expo-secure-store';

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

const PREFIX = 'winalyze.auth.';
const VALID_SECURE_STORE_KEY = /^[A-Za-z0-9._-]+$/;
const SECURE_STORE_CHUNK_SIZE = 1800;
const MAX_SECURE_STORE_CHUNKS = 64;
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
    if (
      parsed.version !== 1 ||
      count === undefined ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > MAX_SECURE_STORE_CHUNKS
    ) {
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
        if (chunks.length > MAX_SECURE_STORE_CHUNKS) {
          throw new Error('auth:storage_value_too_large');
        }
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
    try {
      const storageKey = toSecureStoreKey(key);
      await deleteChunkedValue(storageKey);
      await SecureStore.deleteItemAsync(storageKey);
    } catch (error) {
      logger.warn('auth.storage.delete_failed', { error, key });
      throw error;
    }
  },
};

function createPurgeError(cause?: unknown): Error {
  const error = new Error('auth:local_session_purge_failed') as Error & { cause?: unknown };
  error.cause = cause;
  return error;
}

async function exhaustivelyPurgeKey(key: string): Promise<void> {
  const storageKey = toSecureStoreKey(key);
  const keys = [
    storageKey,
    getChunkManifestKey(storageKey),
    ...Array.from({ length: MAX_SECURE_STORE_CHUNKS }, (_, index) =>
      getChunkKey(storageKey, index),
    ),
  ];

  await Promise.allSettled(keys.map((candidate) => SecureStore.deleteItemAsync(candidate)));

  let remaining: Array<string | null>;
  try {
    remaining = await Promise.all(keys.map((candidate) => SecureStore.getItemAsync(candidate)));
  } catch (error) {
    throw createPurgeError(error);
  }

  if (remaining.some((value) => value !== null)) {
    throw createPurgeError();
  }
}

export async function purgeAuthStorageKeys(keys: readonly string[]): Promise<void> {
  try {
    const results = await Promise.allSettled([...new Set(keys)].map(exhaustivelyPurgeKey));
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (failure) {
      throw failure.reason;
    }
  } catch (error) {
    logger.error('auth.storage.purge_failed', { error });
    if (error instanceof Error && error.message === 'auth:local_session_purge_failed') {
      throw error;
    }
    throw createPurgeError(error);
  }
}

export type AsyncStorageLike = typeof SecureAuthStorage;
