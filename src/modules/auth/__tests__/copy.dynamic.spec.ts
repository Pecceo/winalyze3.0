import { act, waitFor } from '@testing-library/react-native';

import { setLocale } from '@/core/i18n';

import { COPY } from '../constants/copy';

describe('Auth copy', () => {
  afterEach(async () => {
    await act(async () => {
      setLocale('it');
    });
  });

  it('resolves biometric labels from the active locale', async () => {
    expect(COPY.biometricCta).toBe('Accedi con biometria');

    await act(async () => {
      setLocale('en');
    });

    await waitFor(() => {
      expect(COPY.biometricCta).toBe('Use biometrics');
    });
  });
});
