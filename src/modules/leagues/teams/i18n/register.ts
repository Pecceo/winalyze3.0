// File: src/modules/leagues/teams/i18n/register.ts
// Description: Register i18n bundle for the teams module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerTeamsI18n() on screen mount; use lt(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const TEAMS_I18N_NAMESPACE = 'leagues.teams';

let registered = false;

export function registerTeamsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAMS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAMS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function lt(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerTeamsI18n();
  return t(key, fallback, { ns: TEAMS_I18N_NAMESPACE, ...(params ?? {}) });
}
