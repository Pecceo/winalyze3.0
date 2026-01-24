// File: src/modules/player/synopsis/components/SeasonSummaryCard.tsx
// Descrizione: Card con riassunto stagione in corso (player_general_stats).

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';
import type { SeasonStats } from '../services/schemas';

type Props = {
  stats: SeasonStats | null;
  isLoading?: boolean;
};

export function SeasonSummaryCard({ stats, isLoading = false }: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.xl,
      padding: theme.spacing.lg,
    },
    heroRow: {
      justifyContent: 'center',
      minHeight: Math.round(theme.spacing['7xl']),
      position: 'relative',
    },
    kpiBlock: {
      alignItems: 'center',
      minWidth: 0,
      position: 'absolute',
      width: Math.round(theme.spacing['6xl']),
    },
    kpiCenter: { left: '50%' },
    kpiLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    kpiLeft: { left: '25%' },
    kpiRight: { left: '75%' },
    kpiValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.header.fontFamily,
      fontSize: theme.fontSizes['2xl'],
    },
    splitRow: {
      justifyContent: 'center',
      marginTop: theme.spacing.lg,
      minHeight: Math.round(theme.spacing['6xl']),
      position: 'relative',
    },
    statBlock: {
      alignItems: 'center',
      minWidth: 0,
      position: 'absolute',
      width: Math.round(theme.spacing['6xl']),
    },
    statLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    statLeft: { left: '37.5%' },
    statRight: { left: '62.5%' },
    statValue: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg },
  });

  const fallback = isLoading ? '—' : 'N/D';
  const matches = stats?.matches_played ?? null;
  const goals = stats?.total_goals ?? null;
  const assists = stats?.total_assists ?? null;
  const yellow = stats?.total_yellow_cards ?? null;
  const red = stats?.total_red_cards ?? null;

  const formatNum = (value: number | null) =>
    value === null || value === undefined ? fallback : String(value);

  return (
    <View style={styles.card}>
      <View style={styles.heroRow}>
        <View
          style={[
            styles.kpiBlock,
            styles.kpiLeft,
            { marginLeft: -Math.round(theme.spacing['6xl'] / 2) },
          ]}
        >
          <Text style={styles.kpiValue}>{formatNum(matches)}</Text>
          <Text style={styles.kpiLabel}>{psy('season.matches', 'Partite')}</Text>
        </View>
        <View
          style={[
            styles.kpiBlock,
            styles.kpiCenter,
            { marginLeft: -Math.round(theme.spacing['6xl'] / 2) },
          ]}
        >
          <Text style={styles.kpiValue}>{formatNum(goals)}</Text>
          <Text style={styles.kpiLabel}>{psy('season.goals', 'Gol')}</Text>
        </View>
        <View
          style={[
            styles.kpiBlock,
            styles.kpiRight,
            { marginLeft: -Math.round(theme.spacing['6xl'] / 2) },
          ]}
        >
          <Text style={styles.kpiValue}>{formatNum(assists)}</Text>
          <Text style={styles.kpiLabel}>{psy('season.assists', 'Assist')}</Text>
        </View>
      </View>
      <View style={styles.splitRow}>
        <View
          style={[
            styles.statBlock,
            styles.statLeft,
            { marginLeft: -Math.round(theme.spacing['6xl'] / 2) },
          ]}
        >
          <Text style={styles.statValue}>{formatNum(yellow)}</Text>
          <Text style={styles.statLabel}>{psy('season.yellow', 'Gialli')}</Text>
        </View>
        <View
          style={[
            styles.statBlock,
            styles.statRight,
            { marginLeft: -Math.round(theme.spacing['6xl'] / 2) },
          ]}
        >
          <Text style={styles.statValue}>{formatNum(red)}</Text>
          <Text style={styles.statLabel}>{psy('season.red', 'Rossi')}</Text>
        </View>
      </View>
    </View>
  );
}
