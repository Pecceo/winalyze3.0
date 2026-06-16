// File: src/modules/team/statistics/components/StatsTable.tsx
// Descrizione: Tabella valori medi statistici per squadra (presentazionale).
// Responsabilità: Mostrare etichette localizzate e valori formattati.
// Utilizzo: Composta nello screen TeamStatisticsTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import type { TeamStats as LeagueTeamStats } from '@/modules/leagues/performance';

import { ts } from '../i18n/register';
import type { TeamStatsRow } from '../services/schemas';

type StatKind = 'for' | 'against' | 'possession';
type RowKey = keyof TeamStatsRow | 'avg_possession_pct';

type StatsTableProps = {
  stats: TeamStatsRow | null;
  teamId?: string;
  leagueStats?: LeagueTeamStats[];
};

const LEAGUE_KEY_MAP: Partial<Record<RowKey, keyof LeagueTeamStats>> = {
  avg_possession_pct: 'avg_possession',
  avg_shots_for: 'avg_shots_for',
  avg_shots_against: 'avg_shots_against',
  avg_shots_on_target_for: 'avg_shots_on_target_for',
  avg_shots_on_target_against: 'avg_shots_on_target_against',
  avg_shots_off_for: 'avg_shots_off_for',
  avg_shots_off_against: 'avg_shots_off_against',
  avg_corners_for: 'avg_corners_for',
  avg_corners_against: 'avg_corners_against',
  avg_fouls_for: 'avg_fouls_for',
  avg_fouls_against: 'avg_fouls_against',
  avg_offsides_for: 'avg_offsides_for',
  avg_offsides_against: 'avg_offsides_against',
  avg_yellow_cards_for: 'avg_yellow_cards_for',
  avg_yellow_cards_against: 'avg_yellow_cards_against',
  avg_red_cards_for: 'avg_red_cards_for',
  avg_red_cards_against: 'avg_red_cards_against',
  avg_saves_for: 'avg_saves_for',
  avg_saves_against: 'avg_saves_against',
  avg_tackles_for: 'avg_tackles_for',
  avg_tackles_against: 'avg_tackles_against',
  avg_interceptions_for: 'avg_interceptions_for',
  avg_interceptions_against: 'avg_interceptions_against',
};

const RANK_EDGE_COUNT = 5;
const REVERSED_RANK_KEYS = new Set<RowKey>([
  'avg_fouls_for',
  'avg_fouls_against',
  'avg_offsides_for',
  'avg_offsides_against',
  'avg_saves_for',
  'avg_saves_against',
]);

export function StatsTable({ stats, teamId, leagueStats }: StatsTableProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      padding: theme.spacing.md,
    },
    emptyText: { color: theme.colors.textMuted },
    emptyWrap: { padding: theme.spacing.md },
    label: { color: theme.colors.textPrimary, flex: 1, marginRight: theme.spacing.sm },
    legendDot: {
      borderRadius: 4,
      height: 8,
      marginRight: theme.spacing.xs,
      width: 8,
    },
    legendRow: { alignItems: 'center', flexDirection: 'row', marginBottom: theme.spacing.xs },
    legendText: { color: theme.colors.textSecondary, flex: 1, fontSize: theme.fontSizes.xs },
    legendWrap: { marginBottom: theme.spacing.md },
    row: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.sm,
    },
    section: { marginBottom: theme.spacing.md },
    sectionTitle: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      letterSpacing: 0.6,
      marginBottom: theme.spacing.xs,
      textTransform: 'uppercase',
    },
    value: { color: theme.colors.textPrimary, fontWeight: '600' },
    valueNegative: { color: theme.colors.danger, fontWeight: '600' },
    valuePositive: { color: theme.colors.success, fontWeight: '600' },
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

  // Raggruppo righe per sezione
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
    (key) => ({
      key,
      label: groupLabels[key],
      items: rows.filter((r) => r.group === key),
    }),
  );

  return (
    <View style={styles.card}>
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
      {groups.map((g) => (
        <View key={g.key} style={styles.section}>
          <Text style={styles.sectionTitle}>{g.label}</Text>
          {g.items.map((r) => {
            const tone = getRankTone({
              key: r.key,
              kind: r.kind,
              leagueStats,
              teamId,
            });
            const valueStyle =
              tone === 'positive'
                ? styles.valuePositive
                : tone === 'negative'
                  ? styles.valueNegative
                  : styles.value;
            return (
              <View style={styles.row} key={r.label}>
                <Text style={styles.label}>{r.label}</Text>
                <Text style={valueStyle}>{formatValue(r.key, r.value)}</Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function getRankTone({
  key,
  kind,
  leagueStats,
  teamId,
}: {
  key: RowKey;
  kind: StatKind;
  leagueStats?: LeagueTeamStats[];
  teamId?: string;
}): 'positive' | 'negative' | 'neutral' {
  if (!leagueStats?.length || !teamId) return 'neutral';
  const leagueKey = LEAGUE_KEY_MAP[key];
  if (!leagueKey) return 'neutral';

  const sorted = leagueStats
    .map((row) => ({
      id: String(row.team_id),
      value: Number(row[leagueKey] ?? 0),
    }))
    .sort((a, b) => b.value - a.value);

  const idx = sorted.findIndex((row) => row.id === String(teamId));
  if (idx < 0) return 'neutral';

  const total = sorted.length;
  const topLimit = Math.min(RANK_EDGE_COUNT, total);
  const bottomStart = Math.max(topLimit, total - RANK_EDGE_COUNT);
  const isTop = idx < topLimit;
  const isBottom = idx >= bottomStart;
  const higherIsBetter = REVERSED_RANK_KEYS.has(key) ? kind === 'against' : kind !== 'against';

  if (isTop) {
    return higherIsBetter ? 'positive' : 'negative';
  }
  if (isBottom) {
    return higherIsBetter ? 'negative' : 'positive';
  }

  return 'neutral';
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
