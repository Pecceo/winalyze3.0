// File: src/modules/leagues/matchday/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo Matchday.
// Responsabilità: Caricare risorse it/en nel namespace dedicato e fornire helper di traduzione.
// Utilizzo: usare `md(...)` per le stringhe del modulo; registrazione lazy.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const MATCHDAY_I18N_NAMESPACE = 'leagues.matchday';

let registered = false;

export function registerMatchdayI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCHDAY_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCHDAY_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', MATCHDAY_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', MATCHDAY_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', MATCHDAY_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', MATCHDAY_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function md(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerMatchdayI18n();
  return t(key, fallback, { ns: MATCHDAY_I18N_NAMESPACE, ...(params ?? {}) });
}
