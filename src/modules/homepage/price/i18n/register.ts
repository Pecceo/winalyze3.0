// File: src/modules/homepage/price/i18n/register.ts
// Description: Register i18n bundle for Homepage Price module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerHomepagePriceI18n() on screen mount; use `hp` for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const HOMEPAGE_PRICE_I18N_NAMESPACE = 'homepage.price';

let registered = false;

export function registerHomepagePriceI18n() {
  if (registered) return;
  try {
    void t('common.vs');
  i18next.addResourceBundle('it', HOMEPAGE_PRICE_I18N_NAMESPACE, it, true, true);
  i18next.addResourceBundle('en', HOMEPAGE_PRICE_I18N_NAMESPACE, en, true, true);
  i18next.addResourceBundle('de', HOMEPAGE_PRICE_I18N_NAMESPACE, de, true, true);
  i18next.addResourceBundle('fr', HOMEPAGE_PRICE_I18N_NAMESPACE, fr, true, true);
  i18next.addResourceBundle('es', HOMEPAGE_PRICE_I18N_NAMESPACE, es, true, true);
  i18next.addResourceBundle('pt', HOMEPAGE_PRICE_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function hp(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerHomepagePriceI18n();
  return t(key, fallback, { ns: HOMEPAGE_PRICE_I18N_NAMESPACE, ...(params ?? {}) });
}

export function hpList(key: string, fallback: string[]): string[] {
  registerHomepagePriceI18n();
  const result = i18next.t(key, { ns: HOMEPAGE_PRICE_I18N_NAMESPACE, returnObjects: true });
  return Array.isArray(result) ? result.map(String) : fallback;
}
