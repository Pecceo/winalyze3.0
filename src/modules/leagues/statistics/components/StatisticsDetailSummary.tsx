import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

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

export function StatisticsDetailSummary({
  row,
  metric,
  measure,
  facts,
  loading,
  error,
  onRetry,
  onFixture,
}: {
  row: StatisticsRow;
  metric: StatisticsMetric;
  measure: StatisticsMeasure;
  facts: readonly StatisticsFact[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onFixture: (id: string) => void;
}) {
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
        <View style={s.heroTop}>
          <Text style={s.caption}>
            {comparable
              ? metric.kind === 'rating'
                ? 'VOTO MEDIO'
                : 'PERCENTUALE'
              : measure === 'total'
                ? 'TOTALE STAGIONE'
                : measure === 'per90'
                  ? 'PER 90 MINUTI'
                  : metric.area === 'players'
                    ? 'PER PRESENZA'
                    : 'PER PARTITA'}
          </Text>
          <Text style={s.position}>{row.rank ? `#${row.rank}` : 'Campione ridotto'}</Text>
        </View>
        <Text style={s.value}>{formatStatistic(row.value, metric, measure)}</Text>
        <View style={s.tiles}>
          {!comparable && measure !== 'average' ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>
                {average === null ? '—' : formatStatistic(average, metric, 'average')}
              </Text>
              <Text style={s.caption}>
                {metric.area === 'players' ? 'a presenza' : 'a partita'}
              </Text>
            </View>
          ) : null}
          {!comparable && measure !== 'total' ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>{formatStatistic(row.total, metric, 'total')}</Text>
              <Text style={s.caption}>totale</Text>
            </View>
          ) : null}
          <View style={s.tile}>
            <Text style={s.tileValue}>{row.appearances}</Text>
            <Text style={s.caption}>{metric.area === 'players' ? 'presenze' : 'partite'}</Text>
          </View>
          {metric.denominator ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>{row.denominator.toLocaleString('it-IT')}</Text>
              <Text style={s.caption}>tentativi</Text>
            </View>
          ) : null}
          {metric.kind === 'rating' ? (
            <View style={s.tile}>
              <Text style={s.tileValue}>{row.denominator}</Text>
              <Text style={s.caption}>voti disponibili</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>
      <View style={s.section}>
        <Text style={s.title}>Contributi per partita</Text>
        <Text style={s.meta}>
          {metric.area === 'players' ? row.clubName : 'Avversari della stagione'}
        </Text>
        {loading ? (
          <ActivityIndicator accessibilityLabel="Caricamento contributi" color={C.accent} />
        ) : error ? (
          <View>
            <Text style={s.notice}>Non è stato possibile caricare le partite.</Text>
            <Pressable accessibilityRole="button" onPress={onRetry} style={s.retry}>
              <Text style={s.link}>Riprova</Text>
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
                  {showZero ? 'Mostra solo contributi positivi' : 'Mostra anche le partite a zero'}
                </Text>
              </Pressable>
            ) : null}
            {!consistent ? (
              <Text style={s.notice} testID="league.statistics.detail.discrepancy">
                Il dettaglio disponibile non coincide completamente con il riepilogo stagionale. Il
                valore in classifica resta invariato.
              </Text>
            ) : null}
            {contributions.length ? (
              <Text style={s.meta}>
                {contributions.length} partite in elenco · {facts.length} partite disponibili
              </Text>
            ) : (
              <Text style={s.meta}>
                Nessun contributo positivo disponibile per questa selezione.
              </Text>
            )}
            {contributions.slice(0, count).map((f) => {
              const value = contributionValue(f, metric);
              return (
                <Pressable
                  key={`${f.fixtureId}:${f.clubId}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${f.opponent}, ${value === null ? 'dato non disponibile' : value}`}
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
                      accessibilityLabel={`Logo ${f.opponent}`}
                    />
                  ) : (
                    <View style={[s.logo, s.fallback]}>
                      <Text style={s.caption}>{(f.opponent || '?').slice(0, 2)}</Text>
                    </View>
                  )}
                  <View style={s.name}>
                    <Text style={s.opponent}>{f.opponent || 'Avversario'}</Text>
                    <Text style={s.meta}>
                      {f.date ? new Date(f.date).toLocaleDateString('it-IT') : ''} ·{' '}
                      {f.venue === 'home' ? 'Casa' : 'Trasferta'}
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
                          )}
                    </Text>
                    {metric.denominator && value !== null ? (
                      <Text style={s.meta}>
                        {f.values[metric.field]} / {f.values[metric.denominator]}
                      </Text>
                    ) : null}
                    {value === null ? <Text style={s.meta}>Non disponibile</Text> : null}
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
                <Text style={s.link}>Mostra altre partite</Text>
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
  hero: { borderColor: C.border, borderRadius: 18, borderWidth: 1, marginBottom: 20, padding: 18 },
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
  section: { gap: 8 },
  tile: { flex: 1, gap: 3 },
  tileValue: { color: C.text, fontFamily: 'Sora-SemiBold', fontSize: 18 },
  tiles: {
    borderTopColor: C.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 20,
    paddingTop: 12,
  },
  title: { color: C.text, fontFamily: 'Sora-Bold', fontSize: 15 },
  value: { color: C.text, fontFamily: 'Sora-Bold', fontSize: 42, marginVertical: 8 },
});
