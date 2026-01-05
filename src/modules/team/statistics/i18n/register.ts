// File: src/modules/team/statistics/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo Team Statistics.
// Responsabilità: Caricare risorse it/en nel namespace dedicato e fornire helper di traduzione.
// Utilizzo: invocare registerTeamStatisticsI18n() nello screen; usare `ts` per tradurre le chiavi del modulo.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const TEAM_STATISTICS_I18N_NAMESPACE = 'team.statistics';

let registered = false;

export function registerTeamStatisticsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAM_STATISTICS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAM_STATISTICS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function ts(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerTeamStatisticsI18n();
  return t(key, fallback, { ns: TEAM_STATISTICS_I18N_NAMESPACE, ...(params ?? {}) });
}
