// File: src/modules/leagues/predictions/i18n/register.ts
// Description: i18n registration and helper for leagues/predictions namespace.

import i18next from 'i18next';

import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const PREDICTIONS_I18N_NAMESPACE = 'leagues.predictions';

let registered = false;

export function registerPredictionsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', PREDICTIONS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', PREDICTIONS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', PREDICTIONS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', PREDICTIONS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', PREDICTIONS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', PREDICTIONS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch (err) {
    logger.warn('[leagues.predictions.i18n] registration failed', err);
  }
}

export function lp(key: string, fallback?: string, params?: Record<string, unknown>) {
  registerPredictionsI18n();
  return t(key, fallback, {
    ns: PREDICTIONS_I18N_NAMESPACE,
    ...(params ?? {}),
  });
}
