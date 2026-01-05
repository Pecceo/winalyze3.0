jest.mock('i18next', () => ({
  addResourceBundle: jest.fn(),
}));

jest.mock('@/src/core/i18n', () => ({
  t: (key: string, fallback?: string) => fallback ?? key,
}));

import i18next from 'i18next';

import {
  HOMEPAGE_DUELS_I18N_NAMESPACE,
  hd,
  registerHomepageDuelsI18n,
} from '../i18n/register';

describe('homepage/duels i18n register', () => {
  it('registers bundles once and resolves hd fallback', () => {
    const addResourceBundle = (i18next as unknown as { addResourceBundle: jest.Mock })
      .addResourceBundle;
    registerHomepageDuelsI18n();
    registerHomepageDuelsI18n();

    expect(addResourceBundle).toHaveBeenCalledWith(
      'it',
      HOMEPAGE_DUELS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'en',
      HOMEPAGE_DUELS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'de',
      HOMEPAGE_DUELS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'fr',
      HOMEPAGE_DUELS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'es',
      HOMEPAGE_DUELS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'pt',
      HOMEPAGE_DUELS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledTimes(6);
    expect(hd('some.key', 'Fallback')).toBe('Fallback');
  });
});
