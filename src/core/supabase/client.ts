import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';

import { SecureAuthStorage } from '@/core/auth/storage';
import { bootstrapEnv, EnvBootstrapError } from '@/core/config/env';

import type { Database } from './types';

type SupabaseClientInstance = SupabaseClient<Database>;

let supabaseClient: SupabaseClientInstance | null = null;

export let supabase: SupabaseClientInstance | null = null;

function createSupabaseClient(): SupabaseClientInstance {
  const env = bootstrapEnv();
  const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!anonKey) {
    throw new EnvBootstrapError([
      'EXPO_PUBLIC_SUPABASE_ANON_KEY: Expected EXPO_PUBLIC_SUPABASE_ANON_KEY or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    ]);
  }

  return createClient<Database>(env.EXPO_PUBLIC_SUPABASE_URL, anonKey, {
    auth: {
      storage: {
        getItem: SecureAuthStorage.getItem,
        setItem: SecureAuthStorage.setItem,
        removeItem: SecureAuthStorage.removeItem,
      },
      autoRefreshToken: false,
      persistSession: true,
      detectSessionInUrl: false,
      lock: processLock,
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
