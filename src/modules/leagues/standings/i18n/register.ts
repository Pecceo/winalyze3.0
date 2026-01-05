// File: src/modules/leagues/standings/i18n/register.ts
// Description: Register i18n bundle for the standings module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerStandingsI18n() on screen mount; use st(...) for translations.

import i18next from 'i18next';

import { t } from '@/src/core/i18n';

import en from './en.json';
import it from './it.json';

export const STANDINGS_I18N_NAMESPACE = 'leagues.standings';

let registered = false;

export function registerStandingsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', STANDINGS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', STANDINGS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function st(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerStandingsI18n();
  return t(key, fallback, { ns: STANDINGS_I18N_NAMESPACE, ...(params ?? {}) });
}
