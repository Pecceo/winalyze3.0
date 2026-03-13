import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const TEAM_DETAIL_I18N_NAMESPACE = 'team.detail';

let registered = false;

export function registerTeamDetailI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', TEAM_DETAIL_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', TEAM_DETAIL_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', TEAM_DETAIL_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('fr', TEAM_DETAIL_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('es', TEAM_DETAIL_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('pt', TEAM_DETAIL_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function td(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerTeamDetailI18n();
  return t(key, fallback, { ns: TEAM_DETAIL_I18N_NAMESPACE, ...(params ?? {}) });
}
