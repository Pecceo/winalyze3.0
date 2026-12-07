import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { getLocale, setLocale, type Locale } from '@/core/i18n';

import { explorerCopy } from '../i18n/explorerCopy';
import { explorerMetricTitles } from '../i18n/explorerMetrics';
import { ls } from '../i18n/register';
import { STATISTICS_CATALOG } from '../services/statisticsCatalog';
import { formatStatistic } from '../services/statisticsDataset';

const locales: Locale[] = ['it', 'en', 'de', 'fr', 'es', 'pt'];

describe('current APP-11 explorer translations', () => {
  const originalLocale = getLocale();
  afterAll(() => setLocale(originalLocale));

  it('covers every metric and visible copy key in every supported language', () => {
    const metricIds = STATISTICS_CATALOG.map((metric) => metric.id).sort();
    const copyKeys = Object.keys(explorerCopy.it).sort();
    for (const locale of locales) {
      expect(Object.keys(explorerMetricTitles[locale]).sort()).toEqual(metricIds);
      expect(Object.keys(explorerCopy[locale]).sort()).toEqual(copyKeys);
      for (const value of Object.values(explorerMetricTitles[locale]))
        expect(value.trim()).not.toBe('');
      for (const value of Object.values(explorerCopy[locale])) expect(value.trim()).not.toBe('');
    }
  });

  it('resolves every static translation key used by the active explorer and detail', () => {
    const sources = ['StatisticsExplorer.tsx', 'StatisticsDetailSummary.tsx'].map((name) =>
      readFileSync(join(__dirname, '..', 'components', name), 'utf8'),
    );
    const keys = sources.flatMap((source) =>
      [...source.matchAll(/\btx\(\s*'([^']+)'/g)].map((match) => match[1]!),
    );
    expect(keys.length).toBeGreaterThan(30);
    for (const locale of locales) {
      for (const key of keys) expect(explorerCopy[locale][key]).toBeTruthy();
    }
  });

  it('uses the selected language and its number separators', () => {
    const goals = STATISTICS_CATALOG.find((metric) => metric.id === 'player_goals')!;
    for (const locale of locales) {
      setLocale(locale);
      expect(ls('explorer.metrics.player_goals')).toBe(explorerMetricTitles[locale].player_goals);
      expect(ls('explorer.chooseCategory')).toBe(explorerCopy[locale].chooseCategory);
      expect(ls('explorer.categories', undefined, { count: 1 })).toBe(
        explorerCopy[locale].categories_one!.replace('{{count}}', '1'),
      );
      expect(ls('explorer.matches', undefined, { count: 2 })).toBe(
        explorerCopy[locale].matches_other!.replace('{{count}}', '2'),
      );
      expect(ls('explorer.appearanceCount', undefined, { count: 1 })).toBe(
        explorerCopy[locale].appearanceCount_one!.replace('{{count}}', '1'),
      );
      expect(ls('explorer.appearanceCount', undefined, { count: 2 })).toBe(
        explorerCopy[locale].appearanceCount_other!.replace('{{count}}', '2'),
      );
      expect(ls('explorer.inAppearances', undefined, { count: 2, total: '3' })).toBe(
        explorerCopy[locale]
          .inAppearances_other!.replace('{{count}}', '2')
          .replace('{{total}}', '3'),
      );
      expect(formatStatistic(1234.5, goals, 'average', locale)).toBe(
        (1234.5).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      );
      expect(formatStatistic(0.001, goals, 'average', locale)).toBe(
        `<${(0.01).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      );
    }
  });
});
