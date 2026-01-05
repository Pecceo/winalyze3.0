import i18next from 'i18next';

import { HOMEPAGE_TODAY_I18N_NAMESPACE, ht, registerHomepageTodayI18n } from '../i18n/register';

jest.mock('i18next', () => ({
  addResourceBundle: jest.fn(),
}));

jest.mock('@/core/i18n', () => ({
  t: (key: string, fallback?: string, _opts?: Record<string, unknown>) => fallback ?? key,
}));

describe('homepage.today i18n register', () => {
  test('registers bundles once', () => {
    const addResourceBundle = i18next.addResourceBundle as jest.Mock;

    registerHomepageTodayI18n();
    registerHomepageTodayI18n();

    expect(addResourceBundle).toHaveBeenCalledWith(
      'it',
      HOMEPAGE_TODAY_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'en',
      HOMEPAGE_TODAY_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'de',
      HOMEPAGE_TODAY_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'fr',
      HOMEPAGE_TODAY_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'es',
      HOMEPAGE_TODAY_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'pt',
      HOMEPAGE_TODAY_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledTimes(6);
  });

  test('ht uses fallback', () => {
    expect(ht('key', 'fallback')).toBe('fallback');
  });
});
