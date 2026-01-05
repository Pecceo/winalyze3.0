// File: src/core/auth/storage.ts
// Descrizione: Adapter di storage per Supabase Auth usando Expo SecureStore.
// Responsabilità: Fornire interfaccia AsyncStorage-like per persistere sessioni in modo sicuro.

import * as SecureStore from 'expo-secure-store';

const PREFIX = 'winalyze:auth:';

export const SecureAuthStorage = {
  getItem: async (key: string) => {
    try {
      const v = await SecureStore.getItemAsync(PREFIX + key);
      return v ?? null;
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      await SecureStore.setItemAsync(PREFIX + key, value, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    } catch {
      // ignore
    }
  },
  removeItem: async (key: string) => {
    try {
      await SecureStore.deleteItemAsync(PREFIX + key);
    } catch {
      // ignore
    }
  },
};

export type AsyncStorageLike = typeof SecureAuthStorage;
