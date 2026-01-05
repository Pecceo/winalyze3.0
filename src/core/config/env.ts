import { z } from 'zod';

const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  // Optional keys
  EXPO_PUBLIC_SENTRY_DSN: z.string().url().optional(),
  EXPO_PUBLIC_POSTHOG_API_KEY: z.string().optional(),
  EXPO_USE_CLERK: z.string().optional(),
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().optional(),
});

export type Env = ReturnType<typeof envSchema.parse>;

export function validateEnv(env: Partial<Record<string, string | undefined>>) {
  try {
    const parsed = envSchema.parse({
      EXPO_PUBLIC_SUPABASE_URL: env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      EXPO_PUBLIC_SENTRY_DSN: env.EXPO_PUBLIC_SENTRY_DSN,
      EXPO_PUBLIC_POSTHOG_API_KEY: env.EXPO_PUBLIC_POSTHOG_API_KEY,
      EXPO_USE_CLERK: env.EXPO_USE_CLERK,
      EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    });

    return { ok: true, parsed } as const;
  } catch (err) {
    return { ok: false, error: err } as const;
  }
}
