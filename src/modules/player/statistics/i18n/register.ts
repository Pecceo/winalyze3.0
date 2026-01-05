// File: src/modules/player/statistics/i18n/register.ts
// Description: Register i18n bundle for the player statistics module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerPlayerStatisticsI18n() on screen mount; use ps(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const PLAYER_STATISTICS_I18N_NAMESPACE = 'player.statistics';

let registered = false;

export function registerPlayerStatisticsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', PLAYER_STATISTICS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', PLAYER_STATISTICS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ps(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerPlayerStatisticsI18n();
  return t(key, fallback, { ns: PLAYER_STATISTICS_I18N_NAMESPACE, ...(params ?? {}) });
}
