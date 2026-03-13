// File: src/modules/leagues/referee/i18n/register.ts
// Descrizione: Registrazione del bundle i18n per il modulo Arbitri.
// Responsabilità: Caricare risorse it/en nel namespace dedicato e fornire helper.
// Utilizzo: registerRefereeI18n() all'avvio dello screen; usare rf(...) per tradurre.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const REFEREE_I18N_NAMESPACE = 'leagues.referee';

let registered = false;

export function registerRefereeI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', REFEREE_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', REFEREE_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', REFEREE_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', REFEREE_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', REFEREE_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', REFEREE_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function rf(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerRefereeI18n();
  return t(key, fallback, { ns: REFEREE_I18N_NAMESPACE, ...(params ?? {}) });
}
