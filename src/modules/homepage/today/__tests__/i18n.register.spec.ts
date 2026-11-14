import i18next from 'i18next';

import de from '../i18n/de.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';
import fr from '../i18n/fr.json';
import it from '../i18n/it.json';
import pt from '../i18n/pt.json';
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

  test.each([['it', it], ['en', en], ['de', de], ['fr', fr], ['es', es], ['pt', pt]])('%s includes the new navigation and display strings', (_locale, bundle) => {
    expect(bundle.navigation.unavailableTitle).toBeTruthy();
    expect(bundle.navigation.unavailableStatus).toBeTruthy();
    expect(bundle.status.unknown).toBeTruthy();
    expect(bundle.calendar.title).toBeTruthy();
    expect(bundle.filter.showAll).toBeTruthy();
  });
});
