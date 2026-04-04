import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import ExpoConstants from 'expo-constants';

import { SecureAuthStorage } from '@/core/auth/storage';
import { logger } from '@/core/logger/logger';

import type { Database } from './types';

const SUPABASE_URL_KEY = 'EXPO_PUBLIC_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'EXPO_PUBLIC_SUPABASE_ANON_KEY';
const SUPABASE_PUBLISHABLE_KEY = 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY';

type SupabaseClientInstance = SupabaseClient<Database>;

type SupabaseEnv = {
  url: string;
  anonKey: string;
};

function getEnvVar(key: string): string | undefined {
  if (process.env[key]) {
    return process.env[key];
  }

  const constants = ExpoConstants as unknown as {
    expoConfig?: { extra?: Record<string, string> };
    manifest?: { extra?: Record<string, string> };
  };

  const fromExpoConfig = constants.expoConfig?.extra?.[key];
  if (fromExpoConfig) return fromExpoConfig;

  const fromManifest = constants.manifest?.extra?.[key];
  if (fromManifest) return fromManifest;

  return undefined;
}

function resolveSupabaseEnv(): SupabaseEnv | null {
  const url = getEnvVar(SUPABASE_URL_KEY);
  const anonKey = getEnvVar(SUPABASE_ANON_KEY) ?? getEnvVar(SUPABASE_PUBLISHABLE_KEY);

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

let supabaseClient: SupabaseClientInstance | null = null;
let missingEnvLogged = false;

export let supabase: SupabaseClientInstance | null = null;

function createSupabaseClient(): SupabaseClientInstance | null {
  const env = resolveSupabaseEnv();

  if (!env) {
    if (!missingEnvLogged) {
      missingEnvLogged = true;
      logger.error('core.supabase', 'init:missing-env', {
        hasUrl: !!getEnvVar(SUPABASE_URL_KEY),
        hasAnon: !!(getEnvVar(SUPABASE_ANON_KEY) ?? getEnvVar(SUPABASE_PUBLISHABLE_KEY)),
      });
    }
    return null;
  }

  return createClient<Database>(env.url, env.anonKey, {
    auth: {
      storage: {
        getItem: SecureAuthStorage.getItem,
        setItem: SecureAuthStorage.setItem,
        removeItem: SecureAuthStorage.removeItem,
      },
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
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
  });
}

export function initSupabaseClient(): SupabaseClientInstance | null {
  if (supabaseClient) return supabaseClient;
  supabaseClient = createSupabaseClient();
  supabase = supabaseClient;
  return supabaseClient;
}

export function getSupabaseClient(): SupabaseClientInstance | null {
  return supabaseClient ?? initSupabaseClient();
}

export function resetSupabaseClient() {
  supabaseClient = null;
  supabase = null;
  missingEnvLogged = false;
}
initSupabaseClient();
