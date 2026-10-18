// File: src/modules/match/upcoming/officials/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo officials (runtime).
// Responsabilità: Aggiungere namespace/risorse it/en.
// Utilizzo: invocato all'avvio dello screen OfficialsTabScreen.
import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const OFFICIALS_I18N_NAMESPACE = 'match.prematch.officials';

let registered = false;

export function registerOfficialsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', OFFICIALS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', OFFICIALS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', OFFICIALS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', OFFICIALS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', OFFICIALS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', OFFICIALS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function of(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerOfficialsI18n();
  return t(key, fallback, { ns: OFFICIALS_I18N_NAMESPACE, ...(params ?? {}) });
}
