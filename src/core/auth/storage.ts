// File: src/core/auth/storage.ts
// Descrizione: Adapter di storage per Supabase Auth usando Expo SecureStore.
// Responsabilità: Fornire interfaccia AsyncStorage-like per persistere sessioni in modo sicuro.

import * as SecureStore from 'expo-secure-store';

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

const PREFIX = 'winalyze:auth:';

export const SecureAuthStorage = {
  getItem: async (key: string) => {
    return withBestEffortFallback(
      async () => {
        const value = await SecureStore.getItemAsync(PREFIX + key);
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
        await SecureStore.setItemAsync(PREFIX + key, value, {
          keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        });
      },
      (error) => {
        logger.warn('auth.storage.write_failed', { error, key });
      },
    );
  },
  removeItem: async (key: string) => {
    await runBestEffort(
      async () => {
        await SecureStore.deleteItemAsync(PREFIX + key);
      },
      (error) => {
        logger.warn('auth.storage.delete_failed', { error, key });
      },
    );
  },
};

export type AsyncStorageLike = typeof SecureAuthStorage;
