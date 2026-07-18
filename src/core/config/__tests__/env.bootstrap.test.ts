import ExpoConstants from 'expo-constants';

import { bootstrapEnv, EnvBootstrapError, resetBootstrappedEnv, validateEnv } from '../env';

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
  'EXPO_PUBLIC_APP_ENV',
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
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
      },
    };

    expect(bootstrapEnv()).toEqual(
      expect.objectContaining({
        EXPO_PUBLIC_SUPABASE_URL: 'https://winalyze.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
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
        expect.arrayContaining([expect.stringContaining('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY')]),
      );
    }
  });

  test('accepts a valid Supabase publishable configuration', () => {
    const result = validateEnv({
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
    });

    expect(result.ok).toBe(true);
  });

  test('rejects an invalid Supabase URL', () => {
    const result = validateEnv({
      EXPO_PUBLIC_SUPABASE_URL: 'not-a-url',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
    });

    expect(result.ok).toBe(false);
  });

  test('accepts and preserves optional observability values', () => {
    const result = validateEnv({
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
      EXPO_PUBLIC_SENTRY_DSN: 'https://public@example.ingest.sentry.io/1',
      EXPO_PUBLIC_POSTHOG_API_KEY: 'posthog-key',
      EXPO_PUBLIC_APP_ENV: 'test',
    });

    expect(result).toEqual({
      ok: true,
      parsed: {
        EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
        EXPO_PUBLIC_SENTRY_DSN: 'https://public@example.ingest.sentry.io/1',
        EXPO_PUBLIC_POSTHOG_API_KEY: 'posthog-key',
        EXPO_PUBLIC_APP_ENV: 'test',
      },
    });
  });

  test('rejects a legacy-anon-only configuration', () => {
    const result = validateEnv({
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      EXPO_PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon-value',
    });

    expect(result.ok).toBe(false);
  });

  test('names the required publishable variable in bootstrap errors', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';

    expect(() => bootstrapEnv()).toThrow(/EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  test('falls back to manifest extra when Expo config extra is absent', () => {
    expoConstants.expoConfig = undefined;
    expoConstants.manifest = {
      extra: {
        EXPO_PUBLIC_SUPABASE_URL: 'https://manifest.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'manifest-publishable-key',
      },
    };

    expect(bootstrapEnv()).toEqual(
      expect.objectContaining({
        EXPO_PUBLIC_SUPABASE_URL: 'https://manifest.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'manifest-publishable-key',
      }),
    );
  });

  test('returns the cached environment until reset', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://first.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'first-publishable-key';

    const cached = bootstrapEnv();

    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://second.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'second-publishable-key';

    expect(bootstrapEnv()).toBe(cached);
    expect(bootstrapEnv()).toEqual(
      expect.objectContaining({
        EXPO_PUBLIC_SUPABASE_URL: 'https://first.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'first-publishable-key',
      }),
    );

    resetBootstrappedEnv();

    expect(bootstrapEnv()).toEqual(
      expect.objectContaining({
        EXPO_PUBLIC_SUPABASE_URL: 'https://second.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'second-publishable-key',
      }),
    );
  });
});
