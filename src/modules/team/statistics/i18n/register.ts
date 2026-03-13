// File: src/modules/team/statistics/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo Team Statistics.
// Responsabilità: Caricare risorse it/en nel namespace dedicato e fornire helper di traduzione.
// Utilizzo: invocare registerTeamStatisticsI18n() nello screen; usare `ts` per tradurre le chiavi del modulo.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const TEAM_STATISTICS_I18N_NAMESPACE = 'team.statistics';

let registered = false;

export function registerTeamStatisticsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAM_STATISTICS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAM_STATISTICS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', TEAM_STATISTICS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', TEAM_STATISTICS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', TEAM_STATISTICS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', TEAM_STATISTICS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function ts(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerTeamStatisticsI18n();
  return t(key, fallback, { ns: TEAM_STATISTICS_I18N_NAMESPACE, ...(params ?? {}) });
}
