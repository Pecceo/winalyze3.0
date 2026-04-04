import { act, waitFor } from '@testing-library/react-native';

import { setLocale } from '@/core/i18n';

import { COPY } from '../constants';

describe('Account copy', () => {
  afterEach(async () => {
    await act(async () => {
      setLocale('it');
    });
  });

  it('resolves dynamically from the active locale', async () => {
    expect(COPY.preferencesSave).toBe('Salva modifiche');

    await act(async () => {
      setLocale('en');
    });

    await waitFor(() => {
      expect(COPY.preferencesSave).toBe('Save changes');
    });
  });
});
