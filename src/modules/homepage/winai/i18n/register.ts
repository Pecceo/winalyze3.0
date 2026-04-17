import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const HOMEPAGE_WINAI_I18N_NAMESPACE = 'homepage.winai';

let registered = false;

export function registerHomepageWinAiI18n() {
  if (registered) return;
  try {
    void t('common.retry');
    i18next.addResourceBundle('it', HOMEPAGE_WINAI_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', HOMEPAGE_WINAI_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', HOMEPAGE_WINAI_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', HOMEPAGE_WINAI_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', HOMEPAGE_WINAI_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', HOMEPAGE_WINAI_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore registration errors
  }
}

export function hw(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerHomepageWinAiI18n();
  return t(key, fallback, { ns: HOMEPAGE_WINAI_I18N_NAMESPACE, ...(params ?? {}) });
}
