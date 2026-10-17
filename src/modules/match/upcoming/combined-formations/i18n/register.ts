// File: src/modules/match/upcoming/combined-formations/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo Combined Formations (pre-match).
// Responsabilità: Aggiungere namespace/risorse it/en e offrire helper di traduzione.
// Utilizzo: invocare registerMatchCombinedFormationsI18n() all'avvio della screen; usare cf(...) per tradurre.
import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const COMBINED_FORMATIONS_I18N_NAMESPACE = 'match.upcoming.combined';

let registered = false;

export function registerMatchCombinedFormationsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', COMBINED_FORMATIONS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', COMBINED_FORMATIONS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('es', COMBINED_FORMATIONS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('fr', COMBINED_FORMATIONS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('de', COMBINED_FORMATIONS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('pt', COMBINED_FORMATIONS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function cf(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerMatchCombinedFormationsI18n();
  return t(key, fallback, { ns: COMBINED_FORMATIONS_I18N_NAMESPACE, ...(params ?? {}) });
}
