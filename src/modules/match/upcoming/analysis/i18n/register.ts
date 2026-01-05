// File: src/modules/match/upcoming/analysis/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo PreMatch Analysis.
// Responsabilità: Caricare risorse it/en in un namespace dedicato e offrire helper di traduzione.
// Utilizzo: chiamare registerMatchAnalysisI18n() all'avvio della screen; usare ta(...) per tradurre.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_ANALYSIS_I18N_NAMESPACE = 'match.prematch.analysis';

let registered = false;

export function registerMatchAnalysisI18n() {
  if (registered) return;
  try {
    // Inizializza i18next se non già pronto
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_ANALYSIS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_ANALYSIS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function ta(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerMatchAnalysisI18n();
  return t(key, fallback, { ns: MATCH_ANALYSIS_I18N_NAMESPACE, ...(params ?? {}) });
}
