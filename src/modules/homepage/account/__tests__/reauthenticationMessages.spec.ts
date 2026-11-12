import { COPY } from '../constants';
import { SECURITY_COPY } from '../constants/hardeningCopy';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';

it.each([
  ['reauthentication_required', 'reauthRequired'],
  ['reauthentication_failed', 'reauthFailed'],
  ['reauthentication_unavailable', 'reauthUnavailable'],
  ['reauthentication_cleanup_failed', 'reauthCleanupFailed'],
  ['reauthentication_identity_mismatch', 'reauthIdentityMismatch'],
  ['reauthentication_future_unknown', 'reauthUnavailable'],
  ['deletion_state_unknown', 'deletionUnknown'],
  ['email_change_unknown', 'emailChangeUnknown'],
  ['password_change_unknown', 'passwordChangeUnknown'],
] as const)('maps %s before generic authentication errors', (code, key) => {
  expect(mapErrorToUserMessage({ code })).toBe(SECURITY_COPY[key]);
  expect(mapErrorToUserMessage(new Error(code))).toBe(SECURITY_COPY[key]);
});

it('reports rate limits instead of a wrong password', () => {
  expect(mapErrorToUserMessage({ code: 'reauthentication_rate_limited' })).toBe(
    COPY.errorRateLimit,
  );
});
