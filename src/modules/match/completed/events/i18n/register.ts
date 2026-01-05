// File: src/modules/match/completed/events/i18n/register.ts
// Description: Register i18n bundle for the match completed events module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerMatchEventsI18n() on screen mount; use me(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_EVENTS_I18N_NAMESPACE = 'match.events';

let registered = false;

export function registerMatchEventsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_EVENTS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_EVENTS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function me(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerMatchEventsI18n();
  return t(key, fallback, { ns: MATCH_EVENTS_I18N_NAMESPACE, ...(params ?? {}) });
}
