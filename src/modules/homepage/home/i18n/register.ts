// File: src/modules/homepage/home/i18n/register.ts
// Description: Register i18n bundle for Homepage Home module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerHomepageHomeI18n() on screen mount; use `hh` for translations.

import i18next from 'i18next';

import { t } from '@/src/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const HOMEPAGE_HOME_I18N_NAMESPACE = 'homepage.home';

let registered = false;

export function registerHomepageHomeI18n() {
  if (registered) return;
  try {
    void t('common.vs');
  i18next.addResourceBundle('it', HOMEPAGE_HOME_I18N_NAMESPACE, it, true, true);
  i18next.addResourceBundle('en', HOMEPAGE_HOME_I18N_NAMESPACE, en, true, true);
  i18next.addResourceBundle('de', HOMEPAGE_HOME_I18N_NAMESPACE, de, true, true);
  i18next.addResourceBundle('fr', HOMEPAGE_HOME_I18N_NAMESPACE, fr, true, true);
  i18next.addResourceBundle('es', HOMEPAGE_HOME_I18N_NAMESPACE, es, true, true);
  i18next.addResourceBundle('pt', HOMEPAGE_HOME_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function hh(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerHomepageHomeI18n();
  return t(key, fallback, { ns: HOMEPAGE_HOME_I18N_NAMESPACE, ...(params ?? {}) });
}
