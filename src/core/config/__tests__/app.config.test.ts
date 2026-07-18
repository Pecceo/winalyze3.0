describe('app.config public Supabase environment', () => {
  const previousPublishable = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const previousAnon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    if (previousPublishable === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousPublishable;
    if (previousAnon === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = previousAnon;
    jest.resetModules();
  });

  it('forwards the publishable key and ignores the legacy anon variable', () => {
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_key';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'legacy-anon-value';
    const buildConfig = jest.requireActual('../../../../app.config.js') as (input: {
      config: { extra: Record<string, unknown> };
    }) => { extra: Record<string, unknown> };

    const result = buildConfig({ config: { extra: {} } });

    expect(result.extra.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY).toBe('sb_publishable_key');
    expect(result.extra).not.toHaveProperty('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  });
});
