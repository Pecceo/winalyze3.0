import type { Session, User } from '@supabase/supabase-js';

import { createEmailConfirmationHandler } from '../emailConfirmation';

const user = (email = 'old@example.test', pending = 'new@example.test') =>
  ({
    id: 'owner',
    email,
    new_email: pending,
    email_confirmed_at: '2026-01-01',
  }) as User;
const session = (u = user()) =>
  ({
    user: u,
    access_token: 'fixture-access',
    refresh_token: 'fixture-refresh',
    expires_at: Date.now() / 1000 + 3600,
  }) as Session;

function setup() {
  let current: Session | null = session();
  let revision = 0;
  const readAccount = jest.fn(async () => ({ user: user(), targetEmail: 'new@example.test' }));
  const exchange = jest.fn(async () => {
    current = session(user('new@example.test', ''));
    revision++;
    readAccount.mockResolvedValue({ user: current.user, targetEmail: 'new@example.test' });
    return current;
  });
  const handler = createEmailConfirmationHandler({
    session: () => current,
    revision: () => revision,
    fingerprint: async (code) => `synthetic-digest-${code}`,
    readAccount,
    exchange,
  });
  return {
    handler,
    readAccount,
    exchange,
    setSession: (s: Session | null) => {
      current = s;
      revision++;
    },
  };
}

it('keeps the first confirmation pending without a PKCE request or success', async () => {
  const t = setup();
  await expect(t.handler({ kind: 'pending' })).resolves.toBe('pending');
  expect(t.exchange).not.toHaveBeenCalled();
});

it('recognizes completion only from the authenticated server user and exact owned target', async () => {
  const t = setup();
  t.readAccount.mockResolvedValue({
    user: user('new@example.test', ''),
    targetEmail: 'new@example.test',
  });
  await expect(t.handler({ kind: 'code', code: 'already-used-fixture' })).resolves.toBe(
    'email-updated',
  );
  expect(t.exchange).not.toHaveBeenCalled();
});

it('does not confuse no pending with a completed email change', async () => {
  const t = setup();
  t.readAccount.mockResolvedValue({
    user: user('old@example.test', ''),
    targetEmail: 'new@example.test',
  });
  await expect(t.handler({ kind: 'provider-error', errorCode: 'otp_expired' })).resolves.toBe(
    'invalid',
  );
});

it('does not assert server completion for an expired or absent session', async () => {
  const t = setup();
  t.readAccount.mockResolvedValue({
    user: user('new@example.test', ''),
    targetEmail: 'new@example.test',
  });
  t.setSession(null);
  await expect(t.handler({ kind: 'provider-error', errorCode: 'otp_expired' })).resolves.toBe(
    'invalid',
  );
  t.setSession({ ...session(), expires_at: Date.now() / 1000 - 1 });
  await expect(t.handler({ kind: 'pending' })).resolves.toBe('pending');
});

it('exchanges once across concurrent duplicate delivery and later screen remounts', async () => {
  const t = setup();
  await expect(
    Promise.all([
      t.handler({ kind: 'code', code: 'fixture' }),
      t.handler({ kind: 'code', code: 'fixture' }),
    ]),
  ).resolves.toEqual(['confirmed', 'confirmed']);
  await expect(t.handler({ kind: 'code', code: 'fixture' })).resolves.toBe('email-updated');
  expect(t.exchange).toHaveBeenCalledTimes(1);
});

it.each([
  [{ name: 'AuthPKCECodeVerifierMissingError' }, 'signin-required'],
  [{ code: 'flow_state_not_found' }, 'signin-required'],
  [{ code: 'bad_code_verifier' }, 'invalid'],
  [{ code: 'otp_expired' }, 'invalid'],
  [{ name: 'AuthRetryableFetchError' }, 'unavailable'],
])('classifies failures and never retries a consumed code: %j', async (failure, expected) => {
  const t = setup();
  t.exchange.mockRejectedValue(failure);
  await expect(t.handler({ kind: 'code', code: 'fixture' })).resolves.toBe(expected);
  await expect(t.handler({ kind: 'code', code: 'fixture' })).resolves.toBe(expected);
  expect(t.exchange).toHaveBeenCalledTimes(1);
});

it('cannot reuse a cached exchange to restore a session after logout', async () => {
  const t = setup();
  await t.handler({ kind: 'code', code: 'fixture' });
  t.setSession(null);
  await expect(t.handler({ kind: 'code', code: 'fixture' })).resolves.toBe('signin-required');
  expect(t.exchange).toHaveBeenCalledTimes(1);
});

it('keeps genuine verification and connectivity errors separate', async () => {
  const t = setup();
  await expect(t.handler({ kind: 'provider-error', errorCode: 'otp_expired' })).resolves.toBe(
    'invalid',
  );
  t.readAccount.mockRejectedValue(new Error('offline'));
  await expect(t.handler({ kind: 'code', code: 'fixture' })).resolves.toBe('unavailable');
  expect(t.exchange).not.toHaveBeenCalled();
});
