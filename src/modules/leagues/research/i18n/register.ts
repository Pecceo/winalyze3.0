// File: src/modules/leagues/research/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo leagues/research.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const RESEARCH_I18N_NAMESPACE = 'leagues.research' as const;

let registered = false;

export function registerResearchI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', RESEARCH_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', RESEARCH_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', RESEARCH_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', RESEARCH_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', RESEARCH_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', RESEARCH_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function lr(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerResearchI18n();
  return t(key, fallback, { ns: RESEARCH_I18N_NAMESPACE, ...(params ?? {}) });
}
