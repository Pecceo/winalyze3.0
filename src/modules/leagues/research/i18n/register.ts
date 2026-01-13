// File: src/modules/leagues/research/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo leagues/research.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const RESEARCH_I18N_NAMESPACE = 'leagues.research' as const;

let registered = false;

export function registerResearchI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', RESEARCH_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', RESEARCH_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function lr(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerResearchI18n();
  return t(key, fallback, { ns: RESEARCH_I18N_NAMESPACE, ...(params ?? {}) });
}
