// File: src/modules/player/statistics/components/StatsScoreboard.tsx
// Descrizione: Scoreboard di sintesi della tab Statistiche: numeri chiave + conteggio metriche Top 20.
// Responsabilità: Dare una lettura immediata (voto colorato, gol/assist/minuti) senza espandere le sezioni.
// Utilizzo: Componente disponibile per sintesi statistiche, non montato nella tab principale.

import { BarChart3, Zap } from 'lucide-react-native';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ps } from '../i18n/register';
import type { PlayerStatsRow, Suffix } from '../types';
import { getStatRatingColor } from '../utils/ratingColor';

import { StatsCard } from './StatsCard';

type Cell = {
  key: string;
  label: string;
  value: string;
  color?: string;
};

function formatNumber(value: number | null | undefined, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–';
  try {
    return new Intl.NumberFormat('it-IT', {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    }).format(value);
  } catch {
    return value.toFixed(digits);
  }
}

function formatMinutes(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–';
  return `${Math.round(value)}'`;
}

export function StatsScoreboard({
  row,
  suffix,
  isGoalkeeper,
  eliteCount,
}: {
  row: PlayerStatsRow | null;
  suffix: Suffix;
  isGoalkeeper: boolean;
  eliteCount: number;
}) {
  const theme = useAppTheme();
  const read = (key: string): number | null | undefined =>
    row ? (row as Record<string, number | null | undefined>)[`${key}${suffix}`] : null;

  const ratingValue = read('rating');
  const ratingColor = getStatRatingColor(typeof ratingValue === 'number' ? ratingValue : null, {
    muted: theme.colors.textMuted,
    success: theme.colors.success,
    warning: theme.colors.warning,
    info: theme.colors.info,
    bronze: theme.colors.tierBronze,
    danger: theme.colors.danger,
  });

  const cells: Cell[] = isGoalkeeper
    ? [
        {
          key: 'rating',
          label: ps('summary.rating', 'Voto'),
          value: formatNumber(ratingValue),
          color: ratingColor,
        },
        {
          key: 'saves',
          label: ps('fields.saves', 'Parate'),
          value: formatNumber(read('saves')),
          color: theme.colors.accent,
        },
        {
          key: 'cleansheets',
          label: ps('fields.cleansheets', 'Porta inviolata'),
          value: formatNumber(read('cleansheets')),
        },
        {
          key: 'minutes',
          label: ps('summary.minutes', 'Min'),
          value: formatMinutes(read('minutes_played')),
        },
      ]
    : [
        {
          key: 'rating',
          label: ps('summary.rating', 'Voto'),
          value: formatNumber(ratingValue),
          color: ratingColor,
        },
        {
          key: 'goals',
          label: ps('summary.goals', 'Gol'),
          value: formatNumber(read('goals')),
          color: theme.colors.accent,
        },
        {
          key: 'assists',
          label: ps('summary.assists', 'Assist'),
          value: formatNumber(read('assists')),
        },
        {
          key: 'minutes',
          label: ps('summary.minutes', 'Min'),
          value: formatMinutes(read('minutes_played')),
        },
      ];

  const eliteText =
    eliteCount <= 0
      ? ps('elite.summaryNone', 'Nessuna metrica nella Top 20 del campionato')
      : eliteCount === 1
        ? ps('elite.summaryCountOne', '{{count}} metrica nella Top 20 del campionato', {
            count: eliteCount,
          })
        : ps('elite.summaryCount', '{{count}} metriche nella Top 20 del campionato', {
            count: eliteCount,
          });

  const styles = StyleSheet.create({
    cell: { alignItems: 'center', flex: 1, minWidth: 0, paddingHorizontal: theme.spacing.xs },
    cellDivider: {
      borderLeftColor: theme.colors.border,
      borderLeftWidth: StyleSheet.hairlineWidth,
    },
    cellLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
      textAlign: 'center',
    },
    cellValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
      lineHeight: theme.fontSizes['2xl'] + 2,
    },
    cellsRow: { flexDirection: 'row', marginTop: theme.spacing.lg },
    eliteRow: {
      alignItems: 'center',
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    eliteText: { color: theme.colors.textSecondary, flex: 1, fontSize: theme.fontSizes.xs },
  });

  const styled = (base: ViewStyle, extra?: ViewStyle | null): ViewStyle[] =>
    extra ? [base, extra] : [base];

  return (
    <StatsCard icon={BarChart3} title={ps('summary.title', 'Statistiche')}>
      <View style={styles.cellsRow}>
        {cells.map((cell, index) => (
          <View key={cell.key} style={styled(styles.cell, index > 0 ? styles.cellDivider : null)}>
            <Text
              style={[styles.cellValue, cell.color ? ({ color: cell.color } as TextStyle) : null]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {cell.value}
            </Text>
            <Text style={styles.cellLabel} numberOfLines={1} adjustsFontSizeToFit>
              {cell.label}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.eliteRow}>
        <Zap color={theme.colors.warning} size={16} strokeWidth={2.4} />
        <Text style={styles.eliteText}>{eliteText}</Text>
      </View>
    </StatsCard>
  );
}
