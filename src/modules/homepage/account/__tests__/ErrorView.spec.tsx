// File: src/modules/homepage/account/__tests__/ErrorView.spec.tsx
import { COPY } from '../constants';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';

describe('mapErrorToUserMessage', () => {
  it('maps network errors to a friendly message', () => {
    expect(mapErrorToUserMessage('Network request failed')).toMatch(/Problema di connessione/i);
  });

  it('maps same-password auth errors to a specific message', () => {
    expect(
      mapErrorToUserMessage({
        code: 'same_password',
        message: 'New password should be different from the old password.',
      }),
    ).toBe(COPY.errorSamePassword);
  });

  it('maps weak-password validation to a specific message', () => {
    expect(mapErrorToUserMessage('Password should be at least 6 characters.')).toBe(
      COPY.errorInvalidPassword,
    );
  });

  it('maps email delivery and rate-limit errors explicitly', () => {
    expect(mapErrorToUserMessage('email rate limit exceeded')).toBe(COPY.errorRateLimit);
    expect(mapErrorToUserMessage('Error sending confirmation email')).toBe(COPY.errorEmailDelivery);
  });

  it('maps missing-session errors to the session message', () => {
    expect(mapErrorToUserMessage('Auth session missing')).toBe(COPY.errorSession);
  });

  it('shows generic message when no specific mapping', () => {
    expect(mapErrorToUserMessage('Some unknown error')).toBe(COPY.errorSubtitle);
  });
});
