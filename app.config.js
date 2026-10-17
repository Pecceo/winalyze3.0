const PUBLIC_RUNTIME_ENV_KEYS = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_SENTRY_DSN',
  'EXPO_PUBLIC_POSTHOG_API_KEY',
  'EXPO_PUBLIC_APP_ENV',
];

function getPublicRuntimeEnv() {
  return PUBLIC_RUNTIME_ENV_KEYS.reduce((extra, key) => {
    const value = process.env[key];
    if (typeof value === 'string' && value.length > 0) {
      extra[key] = value;
    }
    return extra;
  }, {});
}

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra ?? {}),
    ...getPublicRuntimeEnv(),
  },
});
