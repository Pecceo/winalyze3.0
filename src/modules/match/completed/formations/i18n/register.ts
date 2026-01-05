// File: src/modules/match/completed/formations/i18n/register.ts
// Description: Register i18n bundle for the match completed formations module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerMatchFormationsI18n() on screen mount; use mf(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_FORMATIONS_I18N_NAMESPACE = 'match.formations';

let registered = false;

export function registerMatchFormationsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_FORMATIONS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_FORMATIONS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function mf(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerMatchFormationsI18n();
  return t(key, fallback, { ns: MATCH_FORMATIONS_I18N_NAMESPACE, ...(params ?? {}) });
}
