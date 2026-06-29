// File: src/modules/team/statistics/components/StatsTable.tsx
// Descrizione: Tabella statistiche squadra a card: barra di confronto + posizione in classifica + valore colorato per rank.
// Responsabilità: Mostrare etichette localizzate, valori formattati e contesto visivo.
// Utilizzo: Composta nello screen TeamStatisticsTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import type { TeamStats as LeagueTeamStats } from '@/modules/leagues/performance';

import { ts } from '../i18n/register';
import type { TeamStatsRow } from '../services/schemas';
import { withAlpha } from '../utils/color';
import { getRankInfo, type RankTone, type RowKey, type StatKind } from '../utils/rank';

type StatsTableProps = {
  stats: TeamStatsRow | null;
  teamId?: string;
  leagueStats?: LeagueTeamStats[];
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
      backgroundColor: theme.colors.surfaceElevated,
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

  const rows: Array<{
    key: RowKey;
    label: string;
    value: number | null | undefined;
    group: 'general' | 'shots' | 'fouls' | 'cards' | 'defense';
    kind: StatKind;
  }> = [
    {
      label: ts('labels.possession', 'Possesso medio'),
      value: stats.avg_possession,
      key: 'avg_possession_pct',
      group: 'general',
      kind: 'possession',
    },
    {
      label: ts('labels.shotsFor', 'Tiri effettuati'),
      value: stats.avg_shots_for,
      key: 'avg_shots_for',
      group: 'shots',
      kind: 'for',
    },
    {
      label: ts('labels.shotsAgainst', 'Tiri subiti'),
      value: stats.avg_shots_against,
      key: 'avg_shots_against',
      group: 'shots',
      kind: 'against',
    },
    {
      label: ts('labels.shotsOnFor', 'Tiri in porta effettuati'),
      value: stats.avg_shots_on_target_for,
      key: 'avg_shots_on_target_for',
      group: 'shots',
      kind: 'for',
    },
    {
      label: ts('labels.shotsOnAgainst', 'Tiri in porta subiti'),
      value: stats.avg_shots_on_target_against,
      key: 'avg_shots_on_target_against',
      group: 'shots',
      kind: 'against',
    },
    {
      label: ts('labels.shotsOffFor', 'Tiri fuori effettuati'),
      value: stats.avg_shots_off_for,
      key: 'avg_shots_off_for',
      group: 'shots',
      kind: 'for',
    },
    {
      label: ts('labels.shotsOffAgainst', 'Tiri fuori subiti'),
      value: stats.avg_shots_off_against,
      key: 'avg_shots_off_against',
      group: 'shots',
      kind: 'against',
    },
    {
      label: ts('labels.cornersFor', 'Corner effettuati'),
      value: stats.avg_corners_for,
      key: 'avg_corners_for',
      group: 'shots',
      kind: 'for',
    },
    {
      label: ts('labels.cornersAgainst', 'Corner subiti'),
      value: stats.avg_corners_against,
      key: 'avg_corners_against',
      group: 'shots',
      kind: 'against',
    },
    {
      label: ts('labels.foulsFor', 'Falli effettuati'),
      value: stats.avg_fouls_for,
      key: 'avg_fouls_for',
      group: 'fouls',
      kind: 'for',
    },
    {
      label: ts('labels.foulsAgainst', 'Falli subiti'),
      value: stats.avg_fouls_against,
      key: 'avg_fouls_against',
      group: 'fouls',
      kind: 'against',
    },
    {
      label: ts('labels.offsidesFor', 'Fuorigioco effettuati'),
      value: stats.avg_offsides_for,
      key: 'avg_offsides_for',
      group: 'fouls',
      kind: 'for',
    },
    {
      label: ts('labels.offsidesAgainst', 'Fuorigioco subiti'),
      value: stats.avg_offsides_against,
      key: 'avg_offsides_against',
      group: 'fouls',
      kind: 'against',
    },
    {
      label: ts('labels.yellowFor', 'Ammonizioni effettuate'),
      value: stats.avg_yellow_cards_for,
      key: 'avg_yellow_cards_for',
      group: 'cards',
      kind: 'for',
    },
    {
      label: ts('labels.yellowAgainst', 'Ammonizioni contro'),
      value: stats.avg_yellow_cards_against,
      key: 'avg_yellow_cards_against',
      group: 'cards',
      kind: 'against',
    },
    {
      label: ts('labels.redFor', 'Espulsioni effettuate'),
      value: stats.avg_red_cards_for,
      key: 'avg_red_cards_for',
      group: 'cards',
      kind: 'for',
    },
    {
      label: ts('labels.redAgainst', 'Espulsioni contro'),
      value: stats.avg_red_cards_against,
      key: 'avg_red_cards_against',
      group: 'cards',
      kind: 'against',
    },
    {
      label: ts('labels.savesFor', 'Parate effettuate'),
      value: stats.avg_saves_for,
      key: 'avg_saves_for',
      group: 'defense',
      kind: 'for',
    },
    {
      label: ts('labels.savesAgainst', 'Parate contro'),
      value: stats.avg_saves_against,
      key: 'avg_saves_against',
      group: 'defense',
      kind: 'against',
    },
    {
      label: ts('labels.tacklesFor', 'Contrasti effettuati'),
      value: stats.avg_tackles_for,
      key: 'avg_tackles_for',
      group: 'defense',
      kind: 'for',
    },
    {
      label: ts('labels.tacklesAgainst', 'Contrasti contro'),
      value: stats.avg_tackles_against,
      key: 'avg_tackles_against',
      group: 'defense',
      kind: 'against',
    },
    {
      label: ts('labels.interceptionsFor', 'Intercetti effettuati'),
      value: stats.avg_interceptions_for,
      key: 'avg_interceptions_for',
      group: 'defense',
      kind: 'for',
    },
    {
      label: ts('labels.interceptionsAgainst', 'Intercetti contro'),
      value: stats.avg_interceptions_against,
      key: 'avg_interceptions_against',
      group: 'defense',
      kind: 'against',
    },
    {
      label: ts('labels.throwinsFor', 'Rimesse laterali effettuate'),
      value: stats.avg_throwins_for,
      key: 'avg_throwins_for',
      group: 'fouls',
      kind: 'for',
    },
    {
      label: ts('labels.throwinsAgainst', 'Rimesse laterali contro'),
      value: stats.avg_throwins_against,
      key: 'avg_throwins_against',
      group: 'fouls',
      kind: 'against',
    },
  ];

  const groupLabels: Record<string, string> = {
    general: ts('groups.general', 'Generale'),
    shots: ts('groups.shots', 'Tiri'),
    fouls: ts('groups.fouls', 'Falli'),
    cards: ts('groups.cards', 'Cartellini'),
    defense: ts('groups.defense', 'Difesa'),
  };
  const groupOrder = ['general', 'shots', 'fouls', 'cards', 'defense'] as const;
  type GroupKey = (typeof groupOrder)[number];
  const groups: Array<{ key: GroupKey; label: string; items: typeof rows }> = groupOrder.map(
    (key) => ({ key, label: groupLabels[key], items: rows.filter((r) => r.group === key) }),
  );

  const toneColor = (tone: RankTone): string =>
    tone === 'positive'
      ? theme.colors.success
      : tone === 'negative'
        ? theme.colors.danger
        : theme.colors.textMuted;
  const kindColor = (kind: StatKind): string =>
    kind === 'against' ? theme.colors.danger : theme.colors.accent;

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
              const rank = getRankInfo({ key: r.key, kind: r.kind, leagueStats, teamId });
              const valueStyle =
                rank.tone === 'positive'
                  ? styles.valuePositive
                  : rank.tone === 'negative'
                    ? styles.valueNegative
                    : styles.value;
              const numeric = typeof r.value === 'number' && Number.isFinite(r.value) ? r.value : 0;
              const barPct =
                r.kind === 'possession'
                  ? clampPercent(numeric <= 1 ? numeric * 100 : numeric)
                  : groupMax > 0
                    ? clampPercent((Math.abs(numeric) / groupMax) * 100)
                    : 0;
              const fill = kindColor(r.kind);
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
                    <Text style={valueStyle}>{formatValue(r.key, r.value)}</Text>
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

function formatValue(key: RowKey, v?: number | null) {
  if (v === null || v === undefined) return '-';
  // Possesso: mostra come percentuale. Se è 0..1 -> moltiplica, se 1..100 assume già percentuale.
  if (key === 'avg_possession_pct') {
    const val = v <= 1 ? v * 100 : v;
    return `${Number(val).toFixed(1)}%`;
  }
  // Interi: nessun decimale
  if (Number.isInteger(v)) return String(v);
  // Medie: 1 decimale se > 10, altrimenti 2
  const num = Number(v);
  return num > 10 ? num.toFixed(1) : num.toFixed(2);
}
