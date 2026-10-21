import { act, waitFor } from '@testing-library/react-native';

import { setLocale } from '@/core/i18n';

import { COPY } from '../constants';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';
import fr from '../i18n/fr.json';
import itLocale from '../i18n/it.json';
import pt from '../i18n/pt.json';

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
      expect(COPY.accountTitle).toBe('Account');
    });
  });

  it.each([
    ['it', 'Sistema', 'Zona pericolosa'],
    ['en', 'System', 'Danger zone'],
    ['de', 'System', 'Gefahrenbereich'],
    ['fr', 'Système', 'Zone dangereuse'],
    ['es', 'Sistema', 'Zona peligrosa'],
    ['pt', 'Sistema', 'Zona de risco'],
  ] as const)('covers APP-07 controls in %s', async (locale, themeSystem, dangerSection) => {
    await act(async () => {
      setLocale(locale);
    });

    await waitFor(() => {
      expect(COPY.themeSystem).toBe(themeSystem);
      expect(COPY.sectionDanger).toBe(dangerSection);
    });
  });

  it('provides every actively used legal subtitle and credential error in every locale', () => {
    const resources = [itLocale, en, de, fr, es, pt];

    resources.forEach((resource) => {
      expect(resource.legal.termsSubtitle).toBeTruthy();
      expect(resource.legal.privacySubtitle).toBeTruthy();
      expect(resource.legal.responsibleSubtitle).toBeTruthy();
      expect(resource.error.invalidEmail).toBeTruthy();
      expect(resource.error.invalidPassword).toBeTruthy();
      expect(resource.error.samePassword).toBeTruthy();
      expect(resource.error.emailUnchanged).toBeTruthy();
      expect(resource.error.emailDelivery).toBeTruthy();
    });
  });
});
