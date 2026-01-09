// File: src/modules/leagues/performance/i18n/register.ts
// Description: Register i18n bundle for the league performance module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerLeaguePerformanceI18n() on screen mount; use lp(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const LEAGUE_PERFORMANCE_I18N_NAMESPACE = 'leagues.performance';

let registered = false;

export function registerLeaguePerformanceI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', LEAGUE_PERFORMANCE_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', LEAGUE_PERFORMANCE_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', LEAGUE_PERFORMANCE_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', LEAGUE_PERFORMANCE_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', LEAGUE_PERFORMANCE_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', LEAGUE_PERFORMANCE_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function lp(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerLeaguePerformanceI18n();
  return t(key, fallback, { ns: LEAGUE_PERFORMANCE_I18N_NAMESPACE, ...(params ?? {}) });
}
