// File: src/modules/match/upcoming/headtohead/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo Testa a testa pre-match.
// Responsabilità: Aggiungere namespace/risorse it/en e offrire helper di traduzione.
// Utilizzo: invocare registerMatchHeadToHeadI18n() all'avvio della screen; usare mh(...) per tradurre.
import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_HEADTOHEAD_I18N_NAMESPACE = 'match.prematch.headtohead';

let registered = false;

export function registerMatchHeadToHeadI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_HEADTOHEAD_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_HEADTOHEAD_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function mh(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerMatchHeadToHeadI18n();
  return t(key, fallback, { ns: MATCH_HEADTOHEAD_I18N_NAMESPACE, ...(params ?? {}) });
}
