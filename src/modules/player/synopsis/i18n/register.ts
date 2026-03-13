// File: src/modules/player/synopsis/i18n/register.ts
// Description: Register i18n bundle for the player synopsis module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerPlayerSynopsisI18n() on screen mount; use psy(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const PLAYER_SYNOPSIS_I18N_NAMESPACE = 'player.synopsis';

let registered = false;

export function registerPlayerSynopsisI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', PLAYER_SYNOPSIS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', PLAYER_SYNOPSIS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', PLAYER_SYNOPSIS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', PLAYER_SYNOPSIS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', PLAYER_SYNOPSIS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', PLAYER_SYNOPSIS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function psy(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerPlayerSynopsisI18n();
  return t(key, fallback, { ns: PLAYER_SYNOPSIS_I18N_NAMESPACE, ...(params ?? {}) });
}
