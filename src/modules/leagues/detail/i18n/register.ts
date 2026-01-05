// File: src/modules/leagues/detail/i18n/register.ts
// Description: Register i18n bundle for leagues detail (header + tabs).
// Responsibility: Add it/en resources into a dedicated namespace and expose helper.

import i18next from 'i18next';

import { t } from '@/src/core/i18n';

import en from './en.json';
import it from './it.json';

export const LEAGUE_DETAIL_I18N_NAMESPACE = 'leagues.detail';

let registered = false;

export function registerLeagueDetailI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', LEAGUE_DETAIL_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', LEAGUE_DETAIL_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ld(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerLeagueDetailI18n();
  return t(key, fallback, { ns: LEAGUE_DETAIL_I18N_NAMESPACE, ...(params ?? {}) });
}
