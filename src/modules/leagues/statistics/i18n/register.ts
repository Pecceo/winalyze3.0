// File: src/modules/leagues/statistics/i18n/register.ts
// Description: Register i18n bundle for the league statistics module.
// Responsibility: Load it/en resources into a dedicated namespace and expose helper.
// Usage: call registerLeagueStatisticsI18n() on screen mount; use ls(...) for translations.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import { explorerCopy } from './explorerCopy';
import { explorerMetricTitles } from './explorerMetrics';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const LEAGUE_STATISTICS_I18N_NAMESPACE = 'leagues.statistics';
const resources = { it, en, de, fr, es, pt };

let registered = false;

export function registerLeagueStatisticsI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    for (const locale of ['it', 'en', 'de', 'fr', 'es', 'pt'] as const) {
      i18next.addResourceBundle(
        locale,
        LEAGUE_STATISTICS_I18N_NAMESPACE,
        {
          ...resources[locale],
          explorer: { ...explorerCopy[locale], metrics: explorerMetricTitles[locale] },
        },
        true,
        true,
      );
    }
    registered = true;
  } catch {
    // ignore i18n registration errors
  }
}

export function ls(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerLeagueStatisticsI18n();
  return t(key, fallback, { ns: LEAGUE_STATISTICS_I18N_NAMESPACE, ...(params ?? {}) });
}
