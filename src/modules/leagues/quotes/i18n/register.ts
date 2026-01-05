// File: src/modules/leagues/quotes/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo quotes.
// Responsabilità: Aggiungere risorse it/en nel namespace del modulo.
// Utilizzo: invocare registerQuotesI18n() all'inizio dello screen QuotesScreen; usare lq(..).

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

let registered = false;
export const QUOTES_I18N_NAMESPACE = 'leagues.quotes' as const;

export function registerQuotesI18n() {
  if (registered) return;
  try {
    // Assicuriamoci che i18next sia inizializzato prima di aggiungere il bundle
    void t('common.vs');
    i18next.addResourceBundle('it', QUOTES_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', QUOTES_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function lq(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerQuotesI18n();
  return t(key, fallback, { ns: QUOTES_I18N_NAMESPACE, ...(params ?? {}) });
}
