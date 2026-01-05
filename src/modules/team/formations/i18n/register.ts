// File: src/modules/team/formations/i18n/register.ts
// Description: Register i18n bundle for the team formations module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerTeamFormationsI18n() on screen mount; use tf(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const TEAM_FORMATIONS_I18N_NAMESPACE = 'team.formations';

let registered = false;

export function registerTeamFormationsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAM_FORMATIONS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAM_FORMATIONS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function tf(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerTeamFormationsI18n();
  return t(key, fallback, { ns: TEAM_FORMATIONS_I18N_NAMESPACE, ...(params ?? {}) });
}
