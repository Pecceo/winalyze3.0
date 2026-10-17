import { createClient, processLock } from '@supabase/supabase-js';

import { EnvBootstrapError, resetBootstrappedEnv } from '@/core/config/env';

import {
  getSupabaseAuthStorageKeys,
  getSupabaseClient,
  initSupabaseClient,
  resetSupabaseClient,
  supabase,
} from '../client';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
  processLock: jest.fn(),
}));

jest.mock('@/core/auth/storage', () => ({
  SecureAuthStorage: {
    getItem: jest.fn(),
    removeItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

const REQUIRED_ENV_KEYS = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
] as const;

type RequiredEnvKey = (typeof REQUIRED_ENV_KEYS)[number];

const createClientMock = createClient as jest.Mock;
const processLockMock = processLock as jest.Mock;
const originalEnv = new Map<RequiredEnvKey, string | undefined>(
  REQUIRED_ENV_KEYS.map((key) => [key, process.env[key]]),
);
const mockClient = { auth: {}, from: jest.fn() };

function resetRuntimeState() {
  resetSupabaseClient();
  resetBootstrappedEnv();
  createClientMock.mockReset();
  createClientMock.mockReturnValue(mockClient);
  processLockMock.mockReset();

  for (const [key, value] of originalEnv.entries()) {
    if (value === undefined) {
      delete process.env[key];
      continue;
    }

    process.env[key] = value;
  }
}

beforeEach(() => {
  resetRuntimeState();

  for (const key of REQUIRED_ENV_KEYS) {
    delete process.env[key];
  }
});

afterEach(() => {
  resetRuntimeState();
});

describe('supabase client bootstrap', () => {
  test('creates and stores a client after env bootstrap', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://winalyze.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';

    const client = initSupabaseClient();

    expect(client).toBe(mockClient);
    expect(getSupabaseClient()).toBe(mockClient);
    expect(createClientMock).toHaveBeenCalledWith(
      'https://winalyze.supabase.co',
      'anon-key',
      expect.objectContaining({
        auth: expect.objectContaining({
          autoRefreshToken: false,
          detectSessionInUrl: false,
          flowType: 'pkce',
          lock: processLockMock,
          persistSession: true,
          storageKey: 'sb-winalyze-auth-token',
        }),
        db: { schema: 'public' },
      }),
    );
    expect(supabase).toBe(mockClient);
  });

  test('derives the complete Supabase auth storage-key inventory', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://winalyze.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';

    expect(getSupabaseAuthStorageKeys()).toEqual([
      'sb-winalyze-auth-token',
      'sb-winalyze-auth-token-code-verifier',
      'sb-winalyze-auth-token-user',
    ]);
  });

  test('accepts the publishable key fallback after env bootstrap', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://winalyze.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'publishable-key';

    initSupabaseClient();

    expect(createClientMock).toHaveBeenCalledWith(
      'https://winalyze.supabase.co',
      'publishable-key',
      expect.any(Object),
    );
  });

  test('throws instead of returning a null client when required env is missing', () => {
    expect(() => initSupabaseClient()).toThrow(EnvBootstrapError);
    expect(createClientMock).not.toHaveBeenCalled();
    expect(supabase).toBeNull();
  });
});
