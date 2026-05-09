import {
  persistQueryClient,
  type PersistQueryClientOptions,
} from '@tanstack/query-persist-client-core';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import type { Query } from '@tanstack/react-query';
import ExpoConstants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

import { isProd, logger } from '@/core/logger/logger';

const PERSIST_KEY = 'rq-cache-v2';
const PERSIST_BUSTER = 'v2';
const PERSIST_MAX_AGE = 1000 * 60 * 60 * 24; // 24 ore
const MMKV_ID = 'rq-cache';
const ENCRYPTION_KEY_STORAGE = 'winalyze.mmkv.query-cache-key';
const CRYPTO_UNAVAILABLE_ERROR = 'query.persistence.crypto_unavailable';
type MMKVStorage = {
  getString: (key: string) => string | null;
  set: (key: string, value: string) => void;
  delete: (key: string) => void;
};
type MMKVModule = {
  MMKV: new (options: { id: string; encryptionKey?: string }) => MMKVStorage;
};

const PERSIST_LEAGUES_MODULES = new Set([
  'standings',
  'teams',
  'matchday',
  'predictions',
  'performance',
  'referee',
]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

let persistenceReady = false;
let persistenceInitPromise: Promise<boolean> | null = null;
const defaultMMKVModuleLoader = () => import('react-native-mmkv') as Promise<MMKVModule>;
let loadMMKVModule = defaultMMKVModuleLoader;
let expoGoRuntimeOverride: boolean | null = null;

function isExpoGoRuntime() {
  if (expoGoRuntimeOverride !== null) return expoGoRuntimeOverride;
  const constants = (ExpoConstants ?? {}) as unknown as {
    appOwnership?: string | null;
    executionEnvironment?: string | null;
  };
  return constants.appOwnership === 'expo' || constants.executionEnvironment === 'storeClient';
}

const generateRandomKey = (size = 32) => {
  const bytes = new Uint8Array(size);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    // Prefer disabling encryption over generating a predictable key.
    throw new Error(CRYPTO_UNAVAILABLE_ERROR);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

function logEncryptionKeyFallback(error: unknown) {
  if (error instanceof Error && error.message === CRYPTO_UNAVAILABLE_ERROR) {
    const payload = { reason: 'crypto_unavailable' };
    if (isProd) {
      logger.warn('query.persistence.encryption_key_unavailable', payload);
    } else {
      logger.info('query.persistence.encryption_key_unavailable', payload);
    }
    return;
  }

  logger.warn('query.persistence.encryption_key_unavailable', { error });
}

function isMMKVRuntimeUnavailable(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes('Failed to create a new MMKV instance') ||
    error.message.includes('synchronous method invocations (JSI)')
  );
}

function logPersistenceInitFailure(error: unknown) {
  if (!isProd && isMMKVRuntimeUnavailable(error)) {
    logger.info('query.persistence.init_failed', { reason: 'mmkv_unavailable' });
    return;
  }

  logger.warn('query.persistence.init_failed', { error });
}

const getOrCreateEncryptionKey = async () => {
  try {
    const existing = await SecureStore.getItemAsync(ENCRYPTION_KEY_STORAGE);
    if (existing) return existing;
    const next = generateRandomKey(32);
    await SecureStore.setItemAsync(ENCRYPTION_KEY_STORAGE, next, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
    return next;
  } catch (error) {
    logEncryptionKeyFallback(error);
    return null;
  }
};

const shouldPersistQuery = (query: Query) => {
  if (query.state.status !== 'success') return false;
  const metaPersist = (query.meta as { persist?: boolean } | undefined)?.persist;
  if (metaPersist === false) return false;
  if (metaPersist === true) return true;
  const key = query.queryKey;
  if (!Array.isArray(key) || key.length === 0) return false;
  const root = String(key[0]);
  if (root === 'leagues_statistics') return true;
  if (root !== 'leagues') return false;
  const moduleKey = String(key[1] ?? '');
  if (moduleKey === 'research') {
    return String(key[2] ?? '') === 'basePlayers';
  }
  return PERSIST_LEAGUES_MODULES.has(moduleKey);
};

export function isQueryClientPersistenceReady() {
  return persistenceReady;
}

async function initializeQueryClientPersistence() {
  const encryptionKey = await getOrCreateEncryptionKey();
  const { MMKV } = await loadMMKVModule();
  const storageOptions: { id: string; encryptionKey?: string } = { id: MMKV_ID };
  if (encryptionKey) storageOptions.encryptionKey = encryptionKey;
  const storage = new MMKV(storageOptions);

  const persister = createSyncStoragePersister({
    storage: {
      getItem: (key) => storage.getString(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    throttleTime: 1000,
    key: PERSIST_KEY,
  });

  const persistenceQueryClient = queryClient as PersistQueryClientOptions['queryClient'];
  const [, restore] = persistQueryClient({
    queryClient: persistenceQueryClient,
    persister,
    maxAge: PERSIST_MAX_AGE,
    buster: PERSIST_BUSTER,
    dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
  });

  await restore;
  persistenceReady = true;
  return true;
}

export async function initQueryClientPersistence() {
  if (process.env.NODE_ENV === 'test') return false;
  if (isExpoGoRuntime()) {
    logger.info('query.persistence.expo_go_skipped');
    return false;
  }
  if (persistenceReady) return true;
  if (persistenceInitPromise) return persistenceInitPromise;

  persistenceInitPromise = initializeQueryClientPersistence()
    .catch((error) => {
      logPersistenceInitFailure(error);
      return false;
    })
    .finally(() => {
      persistenceInitPromise = null;
    });

  return persistenceInitPromise;
}

export function __resetQueryClientPersistenceForTests() {
  persistenceReady = false;
  persistenceInitPromise = null;
  loadMMKVModule = defaultMMKVModuleLoader;
  expoGoRuntimeOverride = null;
}

export function __setQueryClientMMKVLoaderForTests(loader: typeof loadMMKVModule) {
  loadMMKVModule = loader;
}

export function __setQueryClientExpoGoRuntimeForTests(value: boolean | null) {
  expoGoRuntimeOverride = value;
}
