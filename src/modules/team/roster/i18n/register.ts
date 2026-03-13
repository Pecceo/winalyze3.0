// File: src/modules/team/roster/i18n/register.ts
// Description: Register i18n bundle for the team roster module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerTeamRosterI18n() on screen mount; use tr(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const TEAM_ROSTER_I18N_NAMESPACE = 'team.roster';

let registered = false;

export function registerTeamRosterI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAM_ROSTER_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAM_ROSTER_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', TEAM_ROSTER_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', TEAM_ROSTER_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', TEAM_ROSTER_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', TEAM_ROSTER_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function tr(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerTeamRosterI18n();
  return t(key, fallback, { ns: TEAM_ROSTER_I18N_NAMESPACE, ...(params ?? {}) });
}
