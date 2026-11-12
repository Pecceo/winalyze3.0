import { EMAIL_CONFIRMATION_PENDING_MESSAGE as message } from '@/core/auth/emailConfirmation';

import {
  parseAuthCallbackCode,
  parseEmailConfirmationCallback,
} from '../utils/parseAuthCallbackCode';

const base = 'https://winalyze.it/auth/confirm';
it.each([
  `${base}?message=${encodeURIComponent(message)}`,
  `${base}?message=${encodeURIComponent(message)}#message=${encodeURIComponent(message)}&sb=`,
  `${base}#message=${encodeURIComponent(message)}&sb=`,
  `winalyze://auth/confirm?message=${encodeURIComponent(message)}`,
])('recognizes the first confirmation without issuing credentials: %s', (url) => {
  expect(parseEmailConfirmationCallback(url)).toEqual({ kind: 'pending' });
  expect(parseAuthCallbackCode(url, 'auth/reset-password')).toBeNull();
});
it('recognizes a provider rejection without trusting or displaying its description', () => {
  expect(
    parseEmailConfirmationCallback(
      `${base}?error=access_denied&error_code=otp_expired&error_description=fixture#sb=&error=access_denied&error_code=otp_expired&error_description=fixture`,
    ),
  ).toEqual({ kind: 'provider-error', errorCode: 'otp_expired' });
});
it.each([
  '?message=unknown',
  '?message=a&message=b',
  '?code=a&message=x',
  '#access_token=fixture&refresh_token=fixture',
  '?error_code=otp_expired#error_code=other',
  '?message=' + encodeURIComponent(message) + '&next=https://evil.test',
])('rejects mixed or unapproved parameters: %s', (suffix) => {
  expect(parseEmailConfirmationCallback(base + suffix)).toEqual({ kind: 'invalid' });
});
it('does not widen the recovery code contract or accept another host', () => {
  expect(
    parseAuthCallbackCode(
      'winalyze://auth/reset-password?message=' + encodeURIComponent(message),
      'auth/reset-password',
    ),
  ).toBeNull();
  expect(
    parseEmailConfirmationCallback(
      'https://evil.test/auth/confirm?message=' + encodeURIComponent(message),
    ),
  ).toEqual({ kind: 'invalid' });
});
