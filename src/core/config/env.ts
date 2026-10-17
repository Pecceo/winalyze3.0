import ExpoConstants from 'expo-constants';
import { z } from 'zod';

const envSchema = z
  .object({
    EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
    EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    // Optional keys
    EXPO_PUBLIC_SENTRY_DSN: z.string().url().optional(),
    EXPO_PUBLIC_POSTHOG_API_KEY: z.string().optional(),
    EXPO_PUBLIC_APP_ENV: z.string().min(1).optional(),
  })
  .refine(
    (env) => Boolean(env.EXPO_PUBLIC_SUPABASE_ANON_KEY || env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    {
      message: 'Expected EXPO_PUBLIC_SUPABASE_ANON_KEY or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
      path: ['EXPO_PUBLIC_SUPABASE_ANON_KEY'],
    },
  );

const RUNTIME_ENV_KEYS = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_SENTRY_DSN',
  'EXPO_PUBLIC_POSTHOG_API_KEY',
  'EXPO_PUBLIC_APP_ENV',
] as const;

type RuntimeEnvKey = (typeof RUNTIME_ENV_KEYS)[number];
type RuntimeEnv = Partial<Record<RuntimeEnvKey, string | undefined>>;

const expoConstants = ExpoConstants as unknown as {
  expoConfig?: { extra?: Record<string, unknown> };
  manifest?: { extra?: Record<string, unknown> };
};

let bootstrappedEnv: Env | null = null;

export type Env = z.infer<typeof envSchema>;

export class EnvBootstrapError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid runtime configuration: ${issues.join('; ')}`);
    this.name = 'EnvBootstrapError';
    this.issues = issues;
  }
}

function getRuntimeEnvValue(key: RuntimeEnvKey): string | undefined {
  let fromProcess: string | undefined;
  switch (key) {
    case 'EXPO_PUBLIC_SUPABASE_URL':
      fromProcess = process.env.EXPO_PUBLIC_SUPABASE_URL;
      break;
    case 'EXPO_PUBLIC_SUPABASE_ANON_KEY':
      fromProcess = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      break;
    case 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY':
      fromProcess = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      break;
    case 'EXPO_PUBLIC_SENTRY_DSN':
      fromProcess = process.env.EXPO_PUBLIC_SENTRY_DSN;
      break;
    case 'EXPO_PUBLIC_POSTHOG_API_KEY':
      fromProcess = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
      break;
    case 'EXPO_PUBLIC_APP_ENV':
      fromProcess = process.env.EXPO_PUBLIC_APP_ENV;
      break;
  }
  if (typeof fromProcess === 'string') {
    return fromProcess;
  }

  const fromExpoConfig = expoConstants.expoConfig?.extra?.[key];
  if (typeof fromExpoConfig === 'string') {
    return fromExpoConfig;
  }

  const fromManifest = expoConstants.manifest?.extra?.[key];
  if (typeof fromManifest === 'string') {
    return fromManifest;
  }

  return undefined;
}

function formatEnvIssues(error: unknown): string[] {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'env';
      return `${path}: ${issue.message}`;
    });
  }

  if (error instanceof Error && error.message) {
    return [error.message];
  }

  return ['Unknown runtime configuration error'];
}

export function getRuntimeEnv(): RuntimeEnv {
  return RUNTIME_ENV_KEYS.reduce<RuntimeEnv>((env, key) => {
    env[key] = getRuntimeEnvValue(key);
    return env;
  }, {});
}

export function validateEnv(env: Partial<Record<string, string | undefined>>) {
  try {
    const parsed = envSchema.parse({
      EXPO_PUBLIC_SUPABASE_URL: env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      EXPO_PUBLIC_SENTRY_DSN: env.EXPO_PUBLIC_SENTRY_DSN,
      EXPO_PUBLIC_POSTHOG_API_KEY: env.EXPO_PUBLIC_POSTHOG_API_KEY,
      EXPO_PUBLIC_APP_ENV: env.EXPO_PUBLIC_APP_ENV,
    });

    return { ok: true, parsed } as const;
  } catch (err) {
    return { ok: false, error: err } as const;
  }
}

export function bootstrapEnv(): Env {
  if (bootstrappedEnv) {
    return bootstrappedEnv;
  }

  const result = validateEnv(getRuntimeEnv());

  if (!result.ok) {
    throw new EnvBootstrapError(formatEnvIssues(result.error));
  }

  bootstrappedEnv = result.parsed;
  return bootstrappedEnv;
}

export function resetBootstrappedEnv() {
  bootstrappedEnv = null;
}
