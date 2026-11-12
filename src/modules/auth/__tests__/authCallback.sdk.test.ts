import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';

import { exchangeAuthCallbackSession } from '@/core/auth/authCallback';
import { createEmailConfirmationHandler } from '@/core/auth/emailConfirmation';

import { exchangeAuthCallbackCode } from '../services/authCallback';

let mockClient: SupabaseClient;
const mockFetch = jest.fn();
const memory = new Map<string, string>();
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => mockClient,
  getSupabaseAuthStorageKeys: () => ['fixture-auth'],
}));
jest.mock('@/core/auth/storage', () => ({ purgeAuthStorageKeys: jest.fn() }));
const fixture = () => ({
  access_token: 'fixture-access',
  refresh_token: 'fixture-refresh',
  token_type: 'bearer',
  expires_in: 3600,
  user: { id: 'fixture-user', aud: 'authenticated', user_metadata: {} },
});
beforeEach(async () => {
  memory.clear();
  mockFetch.mockReset().mockImplementation(
    async () =>
      new Response(JSON.stringify(fixture()), {
        headers: { 'Content-Type': 'application/json' },
      }),
  );
  mockClient = createClient('https://fixture.invalid', 'fixture', {
    auth: {
      storageKey: 'fixture-auth',
      flowType: 'pkce',
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: true,
      storage: {
        getItem: (k) => memory.get(k) ?? null,
        setItem: (k, v) => {
          memory.set(k, v);
        },
        removeItem: (k) => {
          memory.delete(k);
        },
      },
    },
    global: { fetch: mockFetch },
  });
  await mockClient.auth.initialize();
});

it('confirms the installed SDK returns PASSWORD_RECOVERY and emits SIGNED_IN for manual PKCE', async () => {
  memory.set('fixture-auth-code-verifier', JSON.stringify('fixture-verifier/PASSWORD_RECOVERY'));
  const events: string[] = [];
  const { data } = mockClient.auth.onAuthStateChange((event) => {
    events.push(event);
  });
  const result = await mockClient.auth.exchangeCodeForSession('fixture-code');
  expect(result.error).toBeNull();
  expect(result.data).toHaveProperty('redirectType', 'PASSWORD_RECOVERY');
  expect(events).toContain('SIGNED_IN');
  expect(events).not.toContain('PASSWORD_RECOVERY');
  data.subscription.unsubscribe();
});

it('accepts the installed SDK recovery response without a fabricated mock shape', async () => {
  memory.set('fixture-auth-code-verifier', JSON.stringify('fixture-verifier/PASSWORD_RECOVERY'));
  await expect(exchangeAuthCallbackCode('fixture-code', 'recovery')).resolves.toBeUndefined();
});

it('rejects a missing verifier (including another device) before any network request', async () => {
  await expect(exchangeAuthCallbackCode('fixture-code', 'recovery')).rejects.toMatchObject({
    name: 'AuthPKCECodeVerifierMissingError',
  });
  expect(mockFetch).not.toHaveBeenCalled();
});

it('does not promote an SDK confirmation exchange to recovery', async () => {
  memory.set('fixture-auth-code-verifier', JSON.stringify('fixture-verifier'));
  await expect(exchangeAuthCallbackCode('fixture-code', 'recovery')).rejects.toThrow(
    'Auth callback flow mismatch',
  );
  expect((await mockClient.auth.getSession()).data.session).toBeNull();
});

it('rejects duplicate delivery after the SDK consumes its verifier', async () => {
  memory.set('fixture-auth-code-verifier', JSON.stringify('fixture-verifier/PASSWORD_RECOVERY'));
  await exchangeAuthCallbackCode('fixture-code', 'recovery');
  const calls = mockFetch.mock.calls.length;
  await expect(exchangeAuthCallbackCode('fixture-code', 'recovery')).rejects.toMatchObject({
    name: 'AuthPKCECodeVerifierMissingError',
  });
  expect(mockFetch).toHaveBeenCalledTimes(calls);
});

it('propagates the SDK expired-link failure without creating a session', async () => {
  memory.set('fixture-auth-code-verifier', JSON.stringify('fixture-verifier/PASSWORD_RECOVERY'));
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ code: 'otp_expired', message: 'Fixture link expired' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  await expect(exchangeAuthCallbackCode('fixture-code', 'recovery')).rejects.toThrow(
    'Fixture link expired',
  );
  expect((await mockClient.auth.getSession()).data.session).toBeNull();
});

it('completes registration through the real confirmation coordinator and SDK without replaying a code', async () => {
  const verifiedUser = {
    ...fixture().user,
    email: 'fixture@example.test',
    email_confirmed_at: '2026-01-01',
  };
  memory.set('fixture-auth-code-verifier', JSON.stringify('fixture-verifier'));
  mockFetch.mockImplementation(async (url: string) => {
    if (url.includes('grant_type=pkce'))
      return new Response(JSON.stringify({ ...fixture(), user: verifiedUser }), {
        headers: { 'Content-Type': 'application/json' },
      });
    if (url.endsWith('/auth/v1/user'))
      return new Response(JSON.stringify(verifiedUser), {
        headers: { 'Content-Type': 'application/json' },
      });
    throw new Error('Unexpected synthetic request');
  });
  let current: Session | null = null;
  let revision = 0;
  const { data } = mockClient.auth.onAuthStateChange((event, next) => {
    current = next;
    if (event === 'SIGNED_IN') revision++;
  });
  const complete = createEmailConfirmationHandler({
    session: () => current,
    revision: () => revision,
    fingerprint: async () => 'synthetic-code-digest',
    exchange: (code) => exchangeAuthCallbackSession(code, 'confirmation'),
    readAccount: async () => {
      if (!current) return null;
      const { data: result, error } = await mockClient.auth.getUser(current.access_token);
      if (error || !result.user) throw new Error('not verified');
      return { user: result.user, targetEmail: null };
    },
  });
  await expect(complete({ kind: 'code', code: 'fixture-code' })).resolves.toBe('confirmed');
  await expect(complete({ kind: 'code', code: 'fixture-code' })).resolves.toBe('confirmed');
  expect(
    mockFetch.mock.calls.filter(([url]) => String(url).includes('grant_type=pkce')),
  ).toHaveLength(1);
  data.subscription.unsubscribe();
});
