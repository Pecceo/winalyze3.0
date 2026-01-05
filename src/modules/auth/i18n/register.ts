// File: src/modules/auth/i18n/register.ts
// Description: Register i18n bundle for Auth module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const AUTH_I18N_NAMESPACE = 'auth';

let registered = false;

export function registerAuthI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', AUTH_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', AUTH_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ta(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerAuthI18n();
  return t(key, fallback, { ns: AUTH_I18N_NAMESPACE, ...(params ?? {}) });
}
