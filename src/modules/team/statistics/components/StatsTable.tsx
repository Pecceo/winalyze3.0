// File: src/modules/team/statistics/components/StatsTable.tsx
// Descrizione: Tabella statistiche squadra a card: barra di confronto + posizione in classifica + valore colorato per rank.
// Responsabilità: Mostrare etichette localizzate, valori formattati e contesto visivo.
// Utilizzo: Composta nello screen TeamStatisticsTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { LeagueTeamStatsRow, OptionalSourceStatus, TeamStatsRow } from '../services/schemas';
import { withAlpha } from '../utils/color';
import {
  getRankBarPercent,
  getRankInfo,
  type RankTone,
  type RowKey,
  type StatDirection,
  type StatKind,
} from '../utils/rank';

type StatsTableProps = {
  stats: TeamStatsRow | null;
  xgStatus: OptionalSourceStatus;
  teamId?: string;
  leagueStats?: LeagueTeamStatsRow[];
};

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function StatsTable({ stats, xgStatus, teamId, leagueStats }: StatsTableProps) {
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
    xgUnavailableText: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      marginBottom: theme.spacing.sm,
    },
  });

  if (!stats) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>{ts('empty', 'Nessuna statistica')}</Text>
      </View>
    );
  }

  type GroupKey = 'base' | 'shots' | 'quality' | 'build' | 'discipline' | 'defense' | 'advanced';
  type RowFormat = 'number' | 'percent' | 'signed';
  const rows: Array<{
    key: RowKey;
    label: string;
    value: number | null | undefined;
    group: GroupKey;
    kind: StatKind;
    direction?: StatDirection;
    format?: RowFormat;
  }> = [
    {
      label: ts('labels.possession', 'Possesso medio'),
      value: stats.avg_possession,
      key: 'avg_possession_pct',
      group: 'base',
      kind: 'possession',
      direction: 'higher-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.goalsFor', 'Goal effettuati'),
      value: stats.avg_goals_for,
      key: 'avg_goals_for',
      group: 'base',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.goalsAgainst', 'Goal subiti'),
      value: stats.avg_goals_against,
      key: 'avg_goals_against',
      group: 'base',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.goalDiff', 'Differenza goal'),
      value: stats.goal_differential,
      key: 'goal_differential',
      group: 'base',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.goalsFor1h', 'Goal 1T effettuati'),
      value: stats.avg_goals_for_1h,
      key: 'avg_goals_for_1h',
      group: 'base',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.goalsAgainst1h', 'Goal 1T subiti'),
      value: stats.avg_goals_against_1h,
      key: 'avg_goals_against_1h',
      group: 'base',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.goalsFor2h', 'Goal 2T effettuati'),
      value: stats.avg_goals_for_2h,
      key: 'avg_goals_for_2h',
      group: 'base',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.goalsAgainst2h', 'Goal 2T subiti'),
      value: stats.avg_goals_against_2h,
      key: 'avg_goals_against_2h',
      group: 'base',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsFor', 'Tiri effettuati'),
      value: stats.avg_shots_for,
      key: 'avg_shots_for',
      group: 'shots',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.shotsAgainst', 'Tiri subiti'),
      value: stats.avg_shots_against,
      key: 'avg_shots_against',
      group: 'shots',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsOnFor', 'Tiri in porta effettuati'),
      value: stats.avg_shots_on_target_for,
      key: 'avg_shots_on_target_for',
      group: 'shots',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.shotsOnAgainst', 'Tiri in porta subiti'),
      value: stats.avg_shots_on_target_against,
      key: 'avg_shots_on_target_against',
      group: 'shots',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsOffFor', 'Tiri fuori effettuati'),
      value: stats.avg_shots_off_for,
      key: 'avg_shots_off_for',
      group: 'shots',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsOffAgainst', 'Tiri fuori subiti'),
      value: stats.avg_shots_off_against,
      key: 'avg_shots_off_against',
      group: 'shots',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.shotsInsideFor', 'Tiri in area effettuati'),
      value: stats.avg_shots_inside_for,
      key: 'avg_shots_inside_for',
      group: 'shots',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.shotsInsideAgainst', 'Tiri in area subiti'),
      value: stats.avg_shots_inside_against,
      key: 'avg_shots_inside_against',
      group: 'shots',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsOutsideFor', 'Tiri fuori area effettuati'),
      value: stats.avg_shots_outside_for,
      key: 'avg_shots_outside_for',
      group: 'shots',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsOutsideAgainst', 'Tiri fuori area subiti'),
      value: stats.avg_shots_outside_against,
      key: 'avg_shots_outside_against',
      group: 'shots',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.shotsBlockedFor', 'Tiri bloccati effettuati'),
      value: stats.avg_shots_blocked_for,
      key: 'avg_shots_blocked_for',
      group: 'shots',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotsBlockedAgainst', 'Tiri bloccati subiti'),
      value: stats.avg_shots_blocked_against,
      key: 'avg_shots_blocked_against',
      group: 'shots',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.cornersFor', 'Corner effettuati'),
      value: stats.avg_corners_for,
      key: 'avg_corners_for',
      group: 'shots',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.cornersAgainst', 'Corner subiti'),
      value: stats.avg_corners_against,
      key: 'avg_corners_against',
      group: 'shots',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.shotDiff', 'Differenza tiri'),
      value: stats.shot_differential,
      key: 'shot_differential',
      group: 'shots',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.shotsOnDiff', 'Differenza tiri in porta'),
      value: stats.shots_on_target_differential,
      key: 'shots_on_target_differential',
      group: 'shots',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.shotAccuracyFor', 'Precisione tiri'),
      value: stats.shot_accuracy_for_pct,
      key: 'shot_accuracy_for_pct',
      group: 'quality',
      kind: 'for',
      direction: 'higher-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.shotAccuracyAgainst', 'Precisione tiri avversaria'),
      value: stats.shot_accuracy_against_pct,
      key: 'shot_accuracy_against_pct',
      group: 'quality',
      kind: 'against',
      direction: 'lower-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.shotConversionFor', 'Conversione tiri'),
      value: stats.shot_conversion_for_pct,
      key: 'shot_conversion_for_pct',
      group: 'quality',
      kind: 'for',
      direction: 'higher-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.shotConversionAgainst', 'Conversione subita'),
      value: stats.shot_conversion_against_pct,
      key: 'shot_conversion_against_pct',
      group: 'quality',
      kind: 'against',
      direction: 'lower-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.bigChancesFor', 'Big chances create'),
      value: stats.avg_big_chances_for,
      key: 'avg_big_chances_for',
      group: 'quality',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.bigChancesAgainst', 'Big chances concesse'),
      value: stats.avg_big_chances_against,
      key: 'avg_big_chances_against',
      group: 'quality',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.bigChancesMissedFor', 'Big chances sprecate'),
      value: stats.avg_big_chances_missed_for,
      key: 'avg_big_chances_missed_for',
      group: 'quality',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.bigChancesMissedAgainst', 'Big chances sprecate avversarie'),
      value: stats.avg_big_chances_missed_against,
      key: 'avg_big_chances_missed_against',
      group: 'quality',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.bigChanceDiff', 'Differenza big chances'),
      value: stats.big_chance_differential,
      key: 'big_chance_differential',
      group: 'quality',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.attacksFor', 'Attacchi effettuati'),
      value: stats.avg_attacks_for,
      key: 'avg_attacks_for',
      group: 'quality',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.attacksAgainst', 'Attacchi subiti'),
      value: stats.avg_attacks_against,
      key: 'avg_attacks_against',
      group: 'quality',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.dangerousAttacksFor', 'Attacchi pericolosi effettuati'),
      value: stats.avg_dangerous_attacks_for,
      key: 'avg_dangerous_attacks_for',
      group: 'quality',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.dangerousAttacksAgainst', 'Attacchi pericolosi subiti'),
      value: stats.avg_dangerous_attacks_against,
      key: 'avg_dangerous_attacks_against',
      group: 'quality',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.passesFor', 'Passaggi effettuati'),
      value: stats.avg_passes_for,
      key: 'avg_passes_for',
      group: 'build',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.passesAgainst', 'Passaggi avversari'),
      value: stats.avg_passes_against,
      key: 'avg_passes_against',
      group: 'build',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.passAccuracyFor', 'Precisione passaggi'),
      value: stats.pass_accuracy_for_pct,
      key: 'pass_accuracy_for_pct',
      group: 'build',
      kind: 'for',
      direction: 'higher-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.passAccuracyAgainst', 'Precisione passaggi avversaria'),
      value: stats.pass_accuracy_against_pct,
      key: 'pass_accuracy_against_pct',
      group: 'build',
      kind: 'against',
      direction: 'lower-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.crossesFor', 'Cross effettuati'),
      value: stats.avg_crosses_for,
      key: 'avg_crosses_for',
      group: 'build',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.crossesAgainst', 'Cross subiti'),
      value: stats.avg_crosses_against,
      key: 'avg_crosses_against',
      group: 'build',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.crossAccuracyFor', 'Precisione cross'),
      value: stats.cross_accuracy_for_pct,
      key: 'cross_accuracy_for_pct',
      group: 'build',
      kind: 'for',
      direction: 'higher-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.crossAccuracyAgainst', 'Precisione cross avversaria'),
      value: stats.cross_accuracy_against_pct,
      key: 'cross_accuracy_against_pct',
      group: 'build',
      kind: 'against',
      direction: 'lower-is-better',
      format: 'percent',
    },
    {
      label: ts('labels.foulsFor', 'Falli effettuati'),
      value: stats.avg_fouls_for,
      key: 'avg_fouls_for',
      group: 'discipline',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.foulsAgainst', 'Falli subiti'),
      value: stats.avg_fouls_against,
      key: 'avg_fouls_against',
      group: 'discipline',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.offsidesFor', 'Fuorigioco effettuati'),
      value: stats.avg_offsides_for,
      key: 'avg_offsides_for',
      group: 'discipline',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.offsidesAgainst', 'Fuorigioco subiti'),
      value: stats.avg_offsides_against,
      key: 'avg_offsides_against',
      group: 'discipline',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.yellowFor', 'Ammonizioni effettuate'),
      value: stats.avg_yellow_cards_for,
      key: 'avg_yellow_cards_for',
      group: 'discipline',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.yellowAgainst', 'Ammonizioni contro'),
      value: stats.avg_yellow_cards_against,
      key: 'avg_yellow_cards_against',
      group: 'discipline',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.redFor', 'Espulsioni effettuate'),
      value: stats.avg_red_cards_for,
      key: 'avg_red_cards_for',
      group: 'discipline',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.redAgainst', 'Espulsioni contro'),
      value: stats.avg_red_cards_against,
      key: 'avg_red_cards_against',
      group: 'discipline',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.throwinsFor', 'Rimesse laterali effettuate'),
      value: stats.avg_throwins_for,
      key: 'avg_throwins_for',
      group: 'build',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.throwinsAgainst', 'Rimesse laterali subite'),
      value: stats.avg_throwins_against,
      key: 'avg_throwins_against',
      group: 'build',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.savesFor', 'Parate effettuate'),
      value: stats.avg_saves_for,
      key: 'avg_saves_for',
      group: 'defense',
      kind: 'for',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.savesAgainst', 'Parate contro'),
      value: stats.avg_saves_against,
      key: 'avg_saves_against',
      group: 'defense',
      kind: 'against',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.tacklesFor', 'Contrasti effettuati'),
      value: stats.avg_tackles_for,
      key: 'avg_tackles_for',
      group: 'defense',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.tacklesAgainst', 'Contrasti contro'),
      value: stats.avg_tackles_against,
      key: 'avg_tackles_against',
      group: 'defense',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.interceptionsFor', 'Intercetti effettuati'),
      value: stats.avg_interceptions_for,
      key: 'avg_interceptions_for',
      group: 'defense',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.interceptionsAgainst', 'Intercetti contro'),
      value: stats.avg_interceptions_against,
      key: 'avg_interceptions_against',
      group: 'defense',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.xgFor', 'xG effettuati'),
      value: stats.avg_xg_for,
      key: 'avg_xg_for',
      group: 'advanced',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.xgAgainst', 'xG subiti'),
      value: stats.avg_xg_against,
      key: 'avg_xg_against',
      group: 'advanced',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.xgDiff', 'Differenza xG'),
      value: stats.xg_differential,
      key: 'xg_differential',
      group: 'advanced',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.xgotFor', 'xGOT effettuati'),
      value: stats.avg_xgot_for,
      key: 'avg_xgot_for',
      group: 'advanced',
      kind: 'for',
      direction: 'higher-is-better',
    },
    {
      label: ts('labels.xgotAgainst', 'xGOT subiti'),
      value: stats.avg_xgot_against,
      key: 'avg_xgot_against',
      group: 'advanced',
      kind: 'against',
      direction: 'lower-is-better',
    },
    {
      label: ts('labels.xgotDiff', 'Differenza xGOT'),
      value: stats.xgot_differential,
      key: 'xgot_differential',
      group: 'advanced',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.goalsMinusXg', 'Goal - xG'),
      value: stats.goals_minus_xg_for,
      key: 'goals_minus_xg_for',
      group: 'advanced',
      kind: 'delta',
      direction: 'higher-is-better',
      format: 'signed',
    },
    {
      label: ts('labels.goalsAgainstMinusXgAgainst', 'Goal subiti - xG subiti'),
      value: stats.goals_against_minus_xg_against,
      key: 'goals_against_minus_xg_against',
      group: 'advanced',
      kind: 'delta',
      direction: 'lower-is-better',
      format: 'signed',
    },
  ];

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
  const showXgUnavailable = xgStatus !== 'available';
  const groups: Array<{ key: GroupKey; label: string; items: typeof visibleRows }> = groupOrder
    .map((key) => ({
      key,
      label: groupLabels[key],
      items: visibleRows.filter((r) => r.group === key),
    }))
    .filter((group) => group.items.length > 0 || (group.key === 'advanced' && showXgUnavailable));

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
            {g.key === 'advanced' && showXgUnavailable ? (
              <Text testID="team.statistics.xg-unavailable" style={styles.xgUnavailableText}>
                {ts(
                  'availability.xgUnavailable',
                  'Metriche xG non disponibili per questa selezione.',
                )}
              </Text>
            ) : null}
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
