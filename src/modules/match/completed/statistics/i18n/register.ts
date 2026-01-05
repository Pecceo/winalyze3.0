// File: src/modules/match/completed/statistics/i18n/register.ts
// Description: Register i18n bundle for the match completed statistics module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerMatchStatisticsI18n() on screen mount; use ms(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_STATISTICS_I18N_NAMESPACE = 'match.statistics';

let registered = false;

export function registerMatchStatisticsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_STATISTICS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_STATISTICS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ms(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerMatchStatisticsI18n();
  return t(key, fallback, { ns: MATCH_STATISTICS_I18N_NAMESPACE, ...(params ?? {}) });
}
