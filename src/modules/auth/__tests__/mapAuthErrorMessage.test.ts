import { mapAuthErrorMessage } from '../utils/mapAuthErrorMessage';

describe('mapAuthErrorMessage', () => {
  it('maps known auth failures to stable user copy', () => {
    expect(
      mapAuthErrorMessage({
        code: 'invalid_login_credentials',
        message: 'Invalid login credentials',
      }),
    ).toBe('Email o password non corretta');

    expect(
      mapAuthErrorMessage({
        code: 'weak_password',
        message: 'Weak password',
      }),
    ).toBe('Password troppo debole');

    expect(
      mapAuthErrorMessage({
        message: 'network timeout while talking to auth',
      }),
    ).toBe('Problema di connessione. Riprova.');

    expect(
      mapAuthErrorMessage({
        code: 'weak_password',
      }),
    ).toBe('Password troppo debole');
  });
});
