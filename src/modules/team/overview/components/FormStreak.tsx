// File: src/modules/team/overview/components/FormStreak.tsx
// Descrizione: Stato di forma della squadra: streak V/P/S + record + % vittorie.
// Responsabilità: Render presentazionale a partire dal FormSummary già calcolato nell'hook.

import { Flame } from 'lucide-react-native';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { to } from '../i18n/register';
import type { FormSummary } from '../types';
import { withAlpha } from '../utils/color';
import {
  getResultColor,
  getResultLetterFallback,
  type MatchResult,
  type ResultPalette,
} from '../utils/result';

import { TeamCard } from './TeamCard';

export function FormStreak({ form }: { form: FormSummary }) {
  const theme = useAppTheme();
  const palette: ResultPalette = {
    win: theme.colors.success,
    draw: theme.colors.textMuted,
    loss: theme.colors.danger,
  };
  const chrono = [...form.results].reverse();
  const total = form.wins + form.draws + form.losses;
  const winRate = total > 0 ? Math.round((form.wins / total) * 100) : null;
  const winRateWidth = (
    winRate !== null ? `${Math.max(winRate > 0 ? 6 : 0, winRate)}%` : '0%'
  ) as `${number}%`;

  const letterFor = (result: MatchResult) =>
    to(
      `form.${result === 'W' ? 'win' : result === 'L' ? 'loss' : 'draw'}`,
      getResultLetterFallback(result),
    );

  const styles = StyleSheet.create({
    chip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 34,
      justifyContent: 'center',
      width: 34,
    },
    chipText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.md },
    chips: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
    record: { flexDirection: 'row', gap: theme.spacing.lg },
    recordLabel: { color: theme.colors.textMuted, fontSize: theme.fontSizes.sm },
    recordPart: { alignItems: 'baseline', flexDirection: 'row', gap: theme.spacing.xs / 2 },
    recordValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.md },
    summaryRow: {
      alignItems: 'center',
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      justifyContent: 'space-between',
      paddingTop: theme.spacing.md,
    },
    winChart: {
      flex: 1,
      minWidth: 150,
    },
    winChartFill: {
      backgroundColor: theme.colors.success,
      borderRadius: theme.radius.pill,
      height: '100%',
    },
    winChartHeader: {
      alignItems: 'baseline',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-end',
      marginBottom: theme.spacing.xs,
    },
    winChartLabel: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    winChartRail: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 8,
      overflow: 'hidden',
    },
    winChartValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
  });

  const records: Array<{ key: MatchResult; value: number }> = [
    { key: 'W', value: form.wins },
    { key: 'D', value: form.draws },
    { key: 'L', value: form.losses },
  ];
  const chronologicalSlots = chrono.map((result, position) => ({
    key: `form-slot:${position}`,
    result,
  }));

  return (
    <TeamCard icon={Flame} title={to('form.title', 'Stato di forma')}>
      <View style={styles.chips}>
        {chronologicalSlots.map((slot) => {
          const color = getResultColor(slot.result, palette);
          return (
            <View key={slot.key} style={[styles.chip, { backgroundColor: withAlpha(color, 0.18) }]}>
              <Text style={[styles.chipText, { color }]}>{letterFor(slot.result)}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.summaryRow}>
        <View style={styles.record}>
          {records.map((item) => (
            <View key={item.key} style={styles.recordPart}>
              <Text style={[styles.recordValue, { color: getResultColor(item.key, palette) }]}>
                {item.value}
              </Text>
              <Text style={styles.recordLabel}>{letterFor(item.key)}</Text>
            </View>
          ))}
        </View>
        {winRate !== null ? (
          <View
            accessibilityLabel={to('form.winRate', '{{value}}% vittorie', { value: winRate })}
            style={styles.winChart}
            testID="team.overview.form.winRate"
          >
            <View style={styles.winChartHeader}>
              <Text style={styles.winChartValue} testID="team.overview.form.winRate.value">
                {`${winRate}%`}
              </Text>
              <Text style={styles.winChartLabel}>{to('form.winRateLabel', 'vittorie')}</Text>
            </View>
            <View style={styles.winChartRail}>
              <View style={[styles.winChartFill, { width: winRateWidth }]} />
            </View>
          </View>
        ) : null}
      </View>
    </TeamCard>
  );
}
