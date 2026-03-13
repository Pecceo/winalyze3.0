// File: src/modules/leagues/detail/i18n/register.ts
// Description: Register i18n bundle for leagues detail (header + tabs).
// Responsibility: Add it/en resources into a dedicated namespace and expose helper.

import i18next from 'i18next';

import { t } from '@/src/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const LEAGUE_DETAIL_I18N_NAMESPACE = 'leagues.detail';

let registered = false;

export function registerLeagueDetailI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', LEAGUE_DETAIL_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', LEAGUE_DETAIL_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', LEAGUE_DETAIL_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', LEAGUE_DETAIL_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', LEAGUE_DETAIL_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', LEAGUE_DETAIL_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ld(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerLeagueDetailI18n();
  return t(key, fallback, { ns: LEAGUE_DETAIL_I18N_NAMESPACE, ...(params ?? {}) });
}
