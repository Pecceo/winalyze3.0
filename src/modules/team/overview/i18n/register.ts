// File: src/modules/team/overview/i18n/register.ts
// Description: Register i18n bundle for Team Overview module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerTeamOverviewI18n() on screen mount; use `to` for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const TEAM_OVERVIEW_I18N_NAMESPACE = 'team.overview';

let registered = false;

export function registerTeamOverviewI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAM_OVERVIEW_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAM_OVERVIEW_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', TEAM_OVERVIEW_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', TEAM_OVERVIEW_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', TEAM_OVERVIEW_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', TEAM_OVERVIEW_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function to(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerTeamOverviewI18n();
  return t(key, fallback, { ns: TEAM_OVERVIEW_I18N_NAMESPACE, ...(params ?? {}) });
}
