// File: src/modules/leagues/statistics/i18n/register.ts
// Description: Register i18n bundle for the league statistics module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerLeagueStatisticsI18n() on screen mount; use ls(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const LEAGUE_STATISTICS_I18N_NAMESPACE = 'leagues.statistics';

let registered = false;

export function registerLeagueStatisticsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', LEAGUE_STATISTICS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', LEAGUE_STATISTICS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', LEAGUE_STATISTICS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', LEAGUE_STATISTICS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', LEAGUE_STATISTICS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', LEAGUE_STATISTICS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ls(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerLeagueStatisticsI18n();
  return t(key, fallback, { ns: LEAGUE_STATISTICS_I18N_NAMESPACE, ...(params ?? {}) });
}
