/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import { formatWinAiCompact, formatWinAiPercent } from '../services/display';
import type { WinAiBankrollSummary } from '../services/schemas';

type BankrollSummaryPanelProps = {
  summary: WinAiBankrollSummary;
};

type MetricItem = {
  key: string;
  label: string;
  value: string;
};

export function BankrollSummaryPanel({ summary }: BankrollSummaryPanelProps): React.ReactElement {
  const theme = useAppTheme();

  const metrics = useMemo<MetricItem[]>(
    () => [
      {
        key: 'profit',
        label: hw('metrics.profit', 'Profitto'),
        value: `${summary.profit >= 0 ? '+' : ''}${formatWinAiCompact(summary.profit)}`,
      },
      {
        key: 'yield',
        label: hw('metrics.yield', 'Yield'),
        value: formatWinAiPercent(summary.yield),
      },
      {
        key: 'roi',
        label: hw('metrics.roi', 'ROI'),
        value: formatWinAiPercent(summary.roi),
      },
      {
        key: 'settled',
        label: hw('metrics.settled', 'Bets settle'),
        value: String(summary.betsSettled),
      },
    ],
    [summary],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          overflow: 'hidden',
        },
        cardBody: {
          padding: theme.spacing.xl,
        },
        grid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.lg,
        },
        metric: {
          backgroundColor: theme.colors.glassOverlay,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          minWidth: '47%',
          padding: theme.spacing.md,
        },
        statsRow: {
          flexDirection: 'row',
          gap: theme.spacing.md,
          marginTop: theme.spacing.lg,
        },
      }),
    [theme],
  );

  return (
    <LinearGradient
      colors={[theme.colors.surfaceElevated, theme.colors.surface, theme.colors.surfaceAlt]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.cardBody}>
        <AppText variant="caption">
          {summary.strategy === 'macchiavelli'
            ? hw('strategy.macchiavelli', 'Macchiavelli')
            : hw('strategy.kelly_prudente', 'Kelly prudente')}
        </AppText>
        <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.sm }}>
          {hw('metrics.bankroll', 'Bankroll')}
        </AppText>
        <AppText variant="header" style={{ marginTop: theme.spacing.xs }}>
          {formatWinAiCompact(summary.bankroll)}u
        </AppText>

        <View style={styles.statsRow}>
          <AppText variant="caption">
            W {summary.wins} / L {summary.losses} / V {summary.voids}
          </AppText>
        </View>

        <View style={styles.grid}>
          {metrics.map((metric) => (
            <View key={metric.key} style={styles.metric}>
              <AppText variant="caption">{metric.label}</AppText>
              <AppText variant="sectionTitle" style={{ marginTop: theme.spacing.xs }}>
                {metric.value}
              </AppText>
            </View>
          ))}
        </View>
      </View>
    </LinearGradient>
  );
}
