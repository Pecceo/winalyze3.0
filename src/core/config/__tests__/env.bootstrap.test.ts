import ExpoConstants from 'expo-constants';

import { bootstrapEnv, EnvBootstrapError, resetBootstrappedEnv } from '../env';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: { extra: {} },
    manifest: { extra: {} },
  },
}));

const RUNTIME_ENV_KEYS = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_SENTRY_DSN',
  'EXPO_PUBLIC_POSTHOG_API_KEY',
  'EXPO_USE_CLERK',
  'EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY',
] as const;

type RuntimeEnvKey = (typeof RUNTIME_ENV_KEYS)[number];

type ExpoConstantsMock = {
  expoConfig?: { extra?: Record<string, string> };
  manifest?: { extra?: Record<string, string> };
};

const expoConstants = ExpoConstants as unknown as ExpoConstantsMock;
const originalEnv = new Map<RuntimeEnvKey, string | undefined>(
  RUNTIME_ENV_KEYS.map((key) => [key, process.env[key]]),
);

function resetRuntimeState() {
  resetBootstrappedEnv();
  expoConstants.expoConfig = { extra: {} };
  expoConstants.manifest = { extra: {} };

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

  for (const key of RUNTIME_ENV_KEYS) {
    delete process.env[key];
  }
});

afterEach(() => {
  resetRuntimeState();
});

describe('bootstrapEnv', () => {
  test('reads required values from Expo constants during bootstrap', () => {
    expoConstants.expoConfig = {
      extra: {
        EXPO_PUBLIC_SUPABASE_URL: 'https://winalyze.supabase.co',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
      },
    };

    expect(bootstrapEnv()).toEqual(
      expect.objectContaining({
        EXPO_PUBLIC_SUPABASE_URL: 'https://winalyze.supabase.co',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
      }),
    );
  });

  test('throws an explicit bootstrap error when required env is missing', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://winalyze.supabase.co';

    expect(() => bootstrapEnv()).toThrow(EnvBootstrapError);

    try {
      bootstrapEnv();
      throw new Error('Expected bootstrapEnv to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(EnvBootstrapError);
      expect((error as EnvBootstrapError).issues).toEqual(
        expect.arrayContaining([expect.stringContaining('EXPO_PUBLIC_SUPABASE_ANON_KEY')]),
      );
    }
  });
});
