// File: src/modules/player/form/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo Player Form.
// Responsabilità: Caricare risorse it/en nel namespace dedicato e fornire helper di traduzione.
// Utilizzo: chiamare pf(...) per tradurre; la registrazione è lazy.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const PLAYER_FORM_I18N_NAMESPACE = 'player.form';

let registered = false;

export function registerPlayerFormI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', PLAYER_FORM_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', PLAYER_FORM_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', PLAYER_FORM_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', PLAYER_FORM_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', PLAYER_FORM_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', PLAYER_FORM_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function pf(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerPlayerFormI18n();
  return t(key, fallback, { ns: PLAYER_FORM_I18N_NAMESPACE, ...(params ?? {}) });
}
