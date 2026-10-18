// File: src/modules/team/statistics/components/StatsTable.tsx
// Descrizione: Tabella statistiche squadra a card: barra di confronto + posizione in classifica + valore colorato per rank.
// Responsabilità: Mostrare etichette localizzate, valori formattati e contesto visivo.
// Utilizzo: Composta nello screen TeamStatisticsTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { LeagueTeamStatsRow, TeamStatsRow } from '../services/schemas';
import { withAlpha } from '../utils/color';
import {
  getRankBarPercent,
  getRankInfo,
  type RankTone,
  type RowKey,
  type StatKind,
} from '../utils/rank';

import { buildStatsRows, type GroupKey } from './StatsTableRows';

type StatsTableProps = {
  stats: TeamStatsRow | null;
  teamId?: string;
  leagueStats?: LeagueTeamStatsRow[];
};

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function StatsTable({ stats, teamId, leagueStats }: StatsTableProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    bar: { borderRadius: theme.radius.pill, height: '100%' },
    barTrack: {
      borderRadius: theme.radius.pill,
      height: 6,
      marginTop: theme.spacing.xs,
      overflow: 'hidden',
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.md,
      padding: theme.spacing.md,
    },
    emptyText: { color: theme.colors.textMuted },
    emptyWrap: { padding: theme.spacing.md },
    label: { color: theme.colors.textPrimary, flex: 1, marginRight: theme.spacing.sm },
    legendDot: { borderRadius: 4, height: 8, marginRight: theme.spacing.xs, width: 8 },
    legendRow: { alignItems: 'center', flexDirection: 'row', marginBottom: theme.spacing.xs },
    legendText: { color: theme.colors.textSecondary, flex: 1, fontSize: theme.fontSizes.xs },
    legendWrap: { marginBottom: theme.spacing.md },
    rankBadge: {
      borderRadius: theme.radius.sm,
      marginRight: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: 1,
    },
    rankText: { fontFamily: theme.fonts.bold, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    row: { paddingVertical: theme.spacing.sm },
    rowTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    sectionTitle: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      letterSpacing: 0.6,
      marginBottom: theme.spacing.sm,
      textTransform: 'uppercase',
    },
    value: { color: theme.colors.textPrimary, fontFamily: theme.fonts.bold },
    valueNegative: { color: theme.colors.danger, fontFamily: theme.fonts.bold },
    valuePositive: { color: theme.colors.success, fontFamily: theme.fonts.bold },
  });

  if (!stats) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>{ts('empty', 'Nessuna statistica')}</Text>
      </View>
    );
  }

  const rows = buildStatsRows(stats);

  const groupLabels: Record<string, string> = {
    base: ts('groups.base', 'Base'),
    shots: ts('groups.shots', 'Tiri'),
    quality: ts('groups.quality', 'Qualità'),
    build: ts('groups.build', 'Costruzione'),
    discipline: ts('groups.discipline', 'Disciplina'),
    defense: ts('groups.defense', 'Difesa'),
    advanced: ts('groups.advanced', 'Avanzate'),
  };
  const groupOrder: GroupKey[] = [
    'base',
    'shots',
    'quality',
    'build',
    'discipline',
    'defense',
    'advanced',
  ];
  const visibleRows = rows.filter(
    (row) => typeof row.value === 'number' && Number.isFinite(row.value),
  );
  const groups: Array<{ key: GroupKey; label: string; items: typeof visibleRows }> = groupOrder
    .map((key) => ({
      key,
      label: groupLabels[key],
      items: visibleRows.filter((r) => r.group === key),
    }))
    .filter((group) => group.items.length > 0);

  if (!groups.length) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>{ts('empty', 'Nessuna statistica')}</Text>
      </View>
    );
  }

  const toneColor = (tone: RankTone): string =>
    tone === 'positive'
      ? theme.colors.success
      : tone === 'negative'
        ? theme.colors.danger
        : theme.colors.textMuted;
  const kindColor = (kind: StatKind): string =>
    kind === 'against' ? theme.colors.danger : theme.colors.accent;
  const rankBarColor = (tone: RankTone): string =>
    tone === 'positive'
      ? theme.colors.success
      : tone === 'negative'
        ? theme.colors.danger
        : theme.colors.accent;

  return (
    <View>
      <View style={styles.legendWrap}>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
          <Text style={styles.legendText}>
            {ts('legend.positive', 'Tra le prime 5 del campionato.')}
          </Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: theme.colors.danger }]} />
          <Text style={styles.legendText}>
            {ts('legend.negative', 'Tra le ultime 5 del campionato.')}
          </Text>
        </View>
      </View>
      {groups.map((g) => {
        const groupMax = Math.max(
          0,
          ...g.items.map((r) =>
            typeof r.value === 'number' && Number.isFinite(r.value) ? Math.abs(r.value) : 0,
          ),
        );
        return (
          <View key={g.key} style={styles.card}>
            <Text style={styles.sectionTitle}>{g.label}</Text>
            {g.items.map((r) => {
              const rank = getRankInfo({
                key: r.key,
                kind: r.kind,
                direction: r.direction,
                leagueStats,
                teamId,
              });
              const valueStyle =
                rank.tone === 'positive'
                  ? styles.valuePositive
                  : rank.tone === 'negative'
                    ? styles.valueNegative
                    : styles.value;
              const numeric = typeof r.value === 'number' && Number.isFinite(r.value) ? r.value : 0;
              const fallbackBarPct =
                r.kind === 'possession'
                  ? clampPercent(numeric <= 1 ? numeric * 100 : numeric)
                  : groupMax > 0
                    ? clampPercent((Math.abs(numeric) / groupMax) * 100)
                    : 0;
              const rankedBarPct = getRankBarPercent(rank);
              const barPct = rankedBarPct ?? fallbackBarPct;
              const fill = rankedBarPct === null ? kindColor(r.kind) : rankBarColor(rank.tone);
              return (
                <View style={styles.row} key={r.label}>
                  <View style={styles.rowTop}>
                    <Text style={styles.label}>{r.label}</Text>
                    {rank.position ? (
                      <View
                        style={[
                          styles.rankBadge,
                          { backgroundColor: withAlpha(toneColor(rank.tone), 0.16) },
                        ]}
                        accessibilityLabel={ts('rank.a11y', 'Posizione {{position}} su {{total}}', {
                          position: rank.position,
                          total: rank.total,
                        })}
                      >
                        <Text style={[styles.rankText, { color: toneColor(rank.tone) }]}>
                          {`${rank.position}°`}
                        </Text>
                      </View>
                    ) : null}
                    <Text style={valueStyle}>{formatValue(r.key, r.value, r.format)}</Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: withAlpha(fill, 0.14) }]}>
                    <View style={[styles.bar, { backgroundColor: fill, width: `${barPct}%` }]} />
                  </View>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

function formatValue(
  key: RowKey,
  v?: number | null,
  format: 'number' | 'percent' | 'signed' = 'number',
) {
  if (v === null || v === undefined) return '-';
  // Possesso: mostra come percentuale. Se è 0..1 -> moltiplica, se 1..100 assume già percentuale.
  if (format === 'percent' || key === 'avg_possession_pct') {
    const val = v <= 1 ? v * 100 : v;
    return `${Number(val).toFixed(1)}%`;
  }
  if (format === 'signed') {
    const num = Number(v);
    const abs = Math.abs(num);
    const display = abs > 10 ? abs.toFixed(1) : abs.toFixed(2);
    if (num > 0) return `+${display}`;
    if (num < 0) return `-${display}`;
    return '0';
  }
  // Interi: nessun decimale
  if (Number.isInteger(v)) return String(v);
  // Medie: 1 decimale se > 10, altrimenti 2
  const num = Number(v);
  return num > 10 ? num.toFixed(1) : num.toFixed(2);
}
