import '@/core/crypto/installCryptoPolyfill';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { authProcessLock } from '@/core/auth/sessionLock';
import { SecureAuthStorage } from '@/core/auth/storage';
import { bootstrapEnv, EnvBootstrapError } from '@/core/config/env';

import type { Database } from './types';

type SupabaseClientInstance = SupabaseClient<Database>;

let supabaseClient: SupabaseClientInstance | null = null;

export let supabase: SupabaseClientInstance | null = null;

function getAuthStorageKey(supabaseUrl: string): string {
  const hostname = new URL(supabaseUrl).hostname;
  const projectRef = hostname.split('.')[0];
  if (!projectRef) {
    throw new Error('Supabase URL does not contain a project reference');
  }
  return `sb-${projectRef}-auth-token`;
}

export function getSupabaseAuthStorageKeys(): string[] {
  const { EXPO_PUBLIC_SUPABASE_URL } = bootstrapEnv();
  const storageKey = getAuthStorageKey(EXPO_PUBLIC_SUPABASE_URL);
  return [storageKey, `${storageKey}-code-verifier`, `${storageKey}-user`];
}

function createSupabaseClient(): SupabaseClientInstance {
  const env = bootstrapEnv();
  const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const storageKey = getAuthStorageKey(env.EXPO_PUBLIC_SUPABASE_URL);

  if (!anonKey) {
    throw new EnvBootstrapError([
      'EXPO_PUBLIC_SUPABASE_ANON_KEY: Expected EXPO_PUBLIC_SUPABASE_ANON_KEY or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    ]);
  }

  return createClient<Database>(env.EXPO_PUBLIC_SUPABASE_URL, anonKey, {
    auth: {
      storageKey,
      storage: {
        getItem: SecureAuthStorage.getItem,
        setItem: SecureAuthStorage.setItem,
        removeItem: SecureAuthStorage.removeItem,
      },
      autoRefreshToken: false,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
      lock: authProcessLock,
    },
    db: {
      schema: 'public',
    },
    global: {
      headers: {
        'x-client-info': 'expo-app',
      },
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }) as SupabaseClientInstance;
}

export function initSupabaseClient(): SupabaseClientInstance {
  if (supabaseClient) return supabaseClient;
  supabaseClient = createSupabaseClient();
  supabase = supabaseClient;
  return supabaseClient;
}

export function getSupabaseClient(): SupabaseClientInstance {
  return supabaseClient ?? initSupabaseClient();
}

export function resetSupabaseClient() {
  supabaseClient = null;
  supabase = null;
}
