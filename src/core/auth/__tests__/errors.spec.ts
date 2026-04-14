import { mapAuthError } from '../errors';

describe('mapAuthError', () => {
  it('maps confirmation email delivery failures explicitly', () => {
    expect(
      mapAuthError({
        code: 'unexpected_failure',
        message: 'Error sending confirmation email',
      }),
    ).toEqual({
      code: 'EMAIL_DELIVERY_FAILED',
      message: 'Error sending confirmation email',
    });
  });

  it('maps invalid country foreign-key failures explicitly', () => {
    expect(
      mapAuthError({
        code: '23503',
        message:
          'insert or update on table "profiles" violates foreign key constraint "profiles_country_id_fkey"',
      }),
    ).toEqual({
      code: 'INVALID_COUNTRY',
      message:
        'insert or update on table "profiles" violates foreign key constraint "profiles_country_id_fkey"',
    });
  });

  it('maps rate limits explicitly', () => {
    expect(
      mapAuthError({
        message: 'For security purposes, you can only request this after 24 seconds.',
      }),
    ).toEqual({
      code: 'RATE_LIMIT',
      message: 'For security purposes, you can only request this after 24 seconds.',
    });
  });

  it('does not inject hardcoded English fallbacks when the provider omits a message', () => {
    expect(
      mapAuthError({
        code: 'weak_password',
      }),
    ).toEqual({
      code: 'WEAK_PASSWORD',
      message: '',
    });
  });
});
