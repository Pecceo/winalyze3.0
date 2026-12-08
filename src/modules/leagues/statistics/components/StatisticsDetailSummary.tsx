import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useLocale } from '@/core/i18n';
import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { ls } from '../i18n/register';
import type { StatisticsMetric, StatisticsMeasure } from '../services/statisticsCatalog';
import { contributionValue, reconcileContributions } from '../services/statisticsContributions';
import {
  formatStatistic,
  type StatisticsFact,
  type StatisticsRow,
} from '../services/statisticsDataset';

const C = {
  muted: '#ACBAC7',
  accent: '#37D6C4',
  text: '#F3F7FA',
  border: '#2C4057',
  notice: '#DCC492',
  rule: '#203A47',
  fallback: '#193444',
};
const tx = (key: string, params?: Record<string, unknown>) =>
  ls(`explorer.${key}`, undefined, params);

export function StatisticsDetailSummary({
  row,
  metric,
  seasonLabel,
  measure,
  facts,
  loading,
  error,
  onRetry,
  onFixture,
}: {
  row: StatisticsRow;
  metric: StatisticsMetric;
  seasonLabel: string;
  measure: StatisticsMeasure;
  facts: readonly StatisticsFact[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onFixture: (id: string) => void;
}) {
  const locale = useLocale();
  const [count, setCount] = useState(10);
  const [showZero, setShowZero] = useState(false);
  const comparable = metric.kind === 'percent' || metric.kind === 'rating';
  const average = comparable ? row.value : row.appearances > 0 ? row.total / row.appearances : null;
  const contributions = [...facts]
    .filter((f) => showZero || contributionValue(f, metric) !== 0)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const consistent = !loading && !error && reconcileContributions(row, facts, metric, measure);
  return (
    <>
      <LinearGradient colors={[C.fallback, '#10202F']} style={s.hero}>
        <Text style={s.scope}>
          {tx(`metrics.${metric.id}`)} · {seasonLabel}
        </Text>
        <View style={s.heroTop}>
          <Text style={s.caption}>
            {comparable
              ? metric.kind === 'rating'
                ? tx('detailRating')
                : tx('detailPercent')
              : measure === 'total'
                ? tx('detailSeasonTotal')
                : measure === 'per90'
                  ? tx('detailPer90')
                  : metric.area === 'players'
                    ? tx('detailAppearance')
                    : tx('detailMatch')}
          </Text>
          <Text style={s.position}>{row.rank ? `#${row.rank}` : tx('reducedSample')}</Text>
        </View>
        <Text style={s.value}>{formatStatistic(row.value, metric, measure, locale)}</Text>
        <View style={s.tiles}>
          {!comparable && measure !== 'average' ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>
                {average === null ? '—' : formatStatistic(average, metric, 'average', locale)}
              </Text>
              <Text style={s.caption}>
                {metric.area === 'players' ? tx('detailAppearance') : tx('detailMatch')}
              </Text>
            </View>
          ) : null}
          {!comparable && measure !== 'total' ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>{formatStatistic(row.total, metric, 'total', locale)}</Text>
              <Text style={s.caption}>{tx('detailTotal')}</Text>
            </View>
          ) : null}
          <View style={s.tile}>
            <Text style={s.tileValue}>{row.appearances}</Text>
            <Text style={s.caption}>
              {metric.area === 'players' ? tx('appearances') : tx('matchNoun')}
            </Text>
          </View>
          {metric.denominator ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>{row.denominator.toLocaleString(locale)}</Text>
              <Text style={s.caption}>{tx('attempts')}</Text>
            </View>
          ) : null}
          {metric.kind === 'rating' ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>{row.denominator}</Text>
              <Text style={s.caption}>{tx('availableRatings')}</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>
      <View style={s.section}>
        <Text style={s.title}>{tx('contributions')}</Text>
        <Text style={s.meta}>
          {metric.area === 'players' ? row.clubName : tx('seasonOpponents')}
        </Text>
        {loading ? (
          <ActivityIndicator accessibilityLabel={tx('contributionsLoading')} color={C.accent} />
        ) : error ? (
          <View>
            <Text style={s.notice}>{tx('matchesLoadFailed')}</Text>
            <Pressable accessibilityRole="button" onPress={onRetry} style={s.retry}>
              <Text style={s.link}>{tx('retry')}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {facts.some((f) => contributionValue(f, metric) === 0) ? (
              <Pressable
                accessibilityRole="button"
                style={s.retry}
                onPress={() => setShowZero((v) => !v)}
              >
                <Text style={s.link}>
                  {showZero ? tx('showPositiveOnly') : tx('showZeroGames')}
                </Text>
              </Pressable>
            ) : null}
            {!consistent ? (
              <Text style={s.notice} testID="league.statistics.detail.discrepancy">
                {tx('discrepancy')}
              </Text>
            ) : null}
            {contributions.length ? (
              <Text style={s.meta}>
                {tx('contributionCount', { shown: contributions.length, available: facts.length })}
              </Text>
            ) : (
              <Text style={s.meta}>{tx('noContributions')}</Text>
            )}
            {contributions.slice(0, count).map((f) => {
              const value = contributionValue(f, metric);
              return (
                <Pressable
                  key={`${f.fixtureId}:${f.clubId}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${f.opponent}, ${value === null ? tx('unavailableValue') : value}`}
                  style={s.match}
                  onPress={() => {
                    if (f.fixtureId) onFixture(f.fixtureId);
                  }}
                >
                  {f.opponentImage ? (
                    <Image
                      source={{ uri: f.opponentImage }}
                      style={s.logo}
                      contentFit="contain"
                      accessibilityLabel={tx('logo', { name: f.opponent })}
                    />
                  ) : (
                    <View style={[s.logo, s.fallback]}>
                      <Text style={s.caption}>{(f.opponent || '?').slice(0, 2)}</Text>
                    </View>
                  )}
                  <View style={s.name}>
                    <Text style={s.opponent}>{f.opponent || tx('opponent')}</Text>
                    <Text style={s.meta}>
                      {f.date ? new Date(f.date).toLocaleDateString(locale) : ''} ·{' '}
                      {f.venue === 'home' ? tx('home') : tx('away')}
                    </Text>
                    {metric.area === 'players' ? (
                      <Text style={s.meta}>
                        {f.clubName}
                        {f.minutes !== null ? ` · ${f.minutes} min` : ''}
                      </Text>
                    ) : null}
                  </View>
                  <View style={s.numbers}>
                    <Text style={s.matchValue}>
                      {value === null
                        ? '—'
                        : formatStatistic(
                            value,
                            metric,
                            metric.kind === 'percent' || metric.kind === 'rating'
                              ? 'average'
                              : 'total',
                            locale,
                          )}
                    </Text>
                    {metric.denominator && value !== null ? (
                      <Text style={s.meta}>
                        {f.values[metric.field]} / {f.values[metric.denominator]}
                      </Text>
                    ) : null}
                    {value === null ? <Text style={s.meta}>{tx('unavailable')}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
            {contributions.length > count ? (
              <Pressable
                accessibilityRole="button"
                style={s.retry}
                onPress={() => setCount((n) => n + 20)}
              >
                <Text style={s.link}>{tx('showMoreMatches')}</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>
    </>
  );
}
const s = StyleSheet.create({
  caption: { color: C.muted, fontSize: 10 },
  fallback: {
    alignItems: 'center',
    backgroundColor: C.fallback,
    borderRadius: 15,
    justifyContent: 'center',
  },
  hero: {
    borderColor: C.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroTop: { alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between' },
  link: { color: C.accent, fontSize: 12 },
  logo: { height: 30, width: 30 },
  match: {
    alignItems: 'center',
    borderBottomColor: C.rule,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 12,
  },
  matchValue: { color: C.text, fontFamily: 'Sora-Bold', fontSize: 18 },
  meta: { color: C.muted, fontSize: 10, lineHeight: 16 },
  name: { flex: 1, minWidth: 0 },
  notice: { color: C.notice, fontSize: 11, lineHeight: 17, marginVertical: 5 },
  numbers: { alignItems: 'flex-end' },
  opponent: { color: C.text, fontFamily: 'Sora-SemiBold', fontSize: 12 },
  position: { color: C.accent, fontFamily: 'Sora-Bold', fontSize: 12 },
  retry: { alignItems: 'center', paddingVertical: 12 },
  scope: { color: C.accent, fontFamily: 'Sora-SemiBold', fontSize: 10, marginBottom: 3 },
  section: { gap: 8 },
  tile: { flex: 1, gap: 1 },
  tileValue: { color: C.text, fontFamily: 'Sora-SemiBold', fontSize: 13 },
  tiles: {
    borderTopColor: C.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  title: { color: C.text, fontFamily: 'Sora-Bold', fontSize: 15 },
  value: { color: C.text, fontFamily: 'Sora-Bold', fontSize: 25, marginVertical: 1 },
});
