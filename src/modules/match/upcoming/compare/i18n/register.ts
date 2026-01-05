// File: src/modules/match/upcoming/compare/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo Compare pre-match.
// Responsabilità: Aggiungere namespace/risorse it/en e offrire helper di traduzione.
// Utilizzo: invocare registerMatchCompareI18n() all'avvio della screen; usare mc(...) per tradurre.
import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_COMPARE_I18N_NAMESPACE = 'match.prematch.compare';

let registered = false;

export function registerMatchCompareI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_COMPARE_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_COMPARE_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function mc(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerMatchCompareI18n();
  return t(key, fallback, { ns: MATCH_COMPARE_I18N_NAMESPACE, ...(params ?? {}) });
}
