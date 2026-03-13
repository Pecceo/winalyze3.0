import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const PLAYER_DETAIL_I18N_NAMESPACE = 'player.detail';

let registered = false;

export function registerPlayerDetailI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', PLAYER_DETAIL_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', PLAYER_DETAIL_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', PLAYER_DETAIL_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', PLAYER_DETAIL_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', PLAYER_DETAIL_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', PLAYER_DETAIL_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function pd(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerPlayerDetailI18n();
  return t(key, fallback, { ns: PLAYER_DETAIL_I18N_NAMESPACE, ...(params ?? {}) });
}
