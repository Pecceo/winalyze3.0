/* eslint-disable react-native/no-inline-styles, react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import { formatWinAiPercent } from '../services/display';
import type { WinAiCalibrationRunSummary } from '../services/schemas';

type CalibrationRunChartProps = {
  runs: WinAiCalibrationRunSummary[];
};

export function CalibrationRunChart({ runs }: CalibrationRunChartProps): React.ReactElement {
  const theme = useAppTheme();
  const maxWinrate = useMemo(() => Math.max(0.1, ...runs.map((run) => run.winrate)), [runs]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        bar: {
          alignItems: 'center',
          flex: 1,
        },
        barFill: {
          backgroundColor: theme.colors.accent,
          borderRadius: theme.borderRadii.md,
          minHeight: 18,
          width: '100%',
        },
        bars: {
          alignItems: 'flex-end',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          height: 180,
          marginTop: theme.spacing.lg,
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          padding: theme.spacing.xl,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.card}>
      <AppText variant="sectionTitle">{hw('chart.title', 'Winrate per calibrazione')}</AppText>
      <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.sm }}>
        {hw('chart.subtitle', 'Ogni barra rappresenta una run settimanale di calibrazione WinAI.')}
      </AppText>

      <View style={styles.bars}>
        {runs.map((run) => {
          const ratio = maxWinrate > 0 ? run.winrate / maxWinrate : 0;
          return (
            <View key={run.runId} style={styles.bar}>
              <AppText variant="caption">{formatWinAiPercent(run.winrate)}</AppText>
              <View
                style={[
                  styles.barFill,
                  {
                    height: Math.max(18, Math.round(140 * ratio)),
                    marginTop: theme.spacing.sm,
                    opacity: run.settledCount > 0 ? 1 : 0.35,
                  },
                ]}
              />
              <AppText variant="caption" style={{ marginTop: theme.spacing.sm }}>
                {run.label}
              </AppText>
              <AppText variant="caption">{run.settledCount} bets</AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}
