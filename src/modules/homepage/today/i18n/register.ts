// File: src/modules/homepage/today/i18n/register.ts
// Description: Register i18n bundle for Homepage Today module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerHomepageTodayI18n() on screen mount; use `ht` for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const HOMEPAGE_TODAY_I18N_NAMESPACE = 'homepage.today';

let registered = false;

export function registerHomepageTodayI18n() {
  if (registered) return;
  try {
    void t('common.vs');
  i18next.addResourceBundle('it', HOMEPAGE_TODAY_I18N_NAMESPACE, it, true, true);
  i18next.addResourceBundle('en', HOMEPAGE_TODAY_I18N_NAMESPACE, en, true, true);
  i18next.addResourceBundle('de', HOMEPAGE_TODAY_I18N_NAMESPACE, de, true, true);
  i18next.addResourceBundle('fr', HOMEPAGE_TODAY_I18N_NAMESPACE, fr, true, true);
  i18next.addResourceBundle('es', HOMEPAGE_TODAY_I18N_NAMESPACE, es, true, true);
  i18next.addResourceBundle('pt', HOMEPAGE_TODAY_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ht(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerHomepageTodayI18n();
  return t(key, fallback, { ns: HOMEPAGE_TODAY_I18N_NAMESPACE, ...(params ?? {}) });
}
