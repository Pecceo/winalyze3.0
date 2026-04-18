/* eslint-disable react-native/no-inline-styles, react-native/no-raw-text, react-native/sort-styles */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { formatWinAiPercent } from '../services/display';
import type { WinAiCalibrationRunSummary } from '../services/schemas';

type CalibrationRunChartProps = {
  runs: WinAiCalibrationRunSummary[];
};

export function CalibrationRunChart({ runs }: CalibrationRunChartProps): React.ReactElement {
  const theme = useAppTheme();
  const [selectedRunId, setSelectedRunId] = useState<number | null>(runs[0]?.runId ?? null);
  const maxWinrate = useMemo(() => Math.max(0.1, ...runs.map((run) => run.winrate)), [runs]);
  const selectedRun = runs.find((run) => run.runId === selectedRunId) ?? runs[0] ?? null;
  const selectedIndex = selectedRun
    ? Math.max(
        0,
        runs.findIndex((run) => run.runId === selectedRun.runId),
      )
    : 0;
  const bubbleAnchor = Math.min(
    86,
    Math.max(6, runs.length > 1 ? (selectedIndex / (runs.length - 1)) * 100 : 6),
  );

  useEffect(() => {
    if (selectedRunId !== null && runs.some((run) => run.runId === selectedRunId)) return;
    setSelectedRunId(runs[0]?.runId ?? null);
  }, [runs, selectedRunId]);

  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.xl,
      borderWidth: 1,
      overflow: 'hidden',
      padding: theme.spacing.lg,
    },
    bars: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      height: 220,
      marginTop: theme.spacing.lg,
    },
    bubble: {
      backgroundColor: theme.colors.surfaceElevated,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      left: `${bubbleAnchor}%`,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      position: 'absolute',
      top: 0,
      transform: [{ translateX: -36 }],
    },
    bubbleWrap: {
      height: 58,
      justifyContent: 'flex-start',
    },
    label: {
      marginTop: theme.spacing.sm,
    },
    bar: {
      alignItems: 'center',
      flex: 1,
    },
    barFill: {
      borderRadius: theme.borderRadii.md,
      minHeight: 18,
      width: '100%',
    },
  });

  return (
    <View style={styles.card}>
      <View style={styles.bubbleWrap}>
        {selectedRun ? (
          <View style={styles.bubble}>
            <AppText variant="label">{formatWinAiPercent(selectedRun.winrate)}</AppText>
            <AppText variant="caption">{`su ${selectedRun.settledCount} bet`}</AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.bars}>
        {runs.map((run, index) => {
          const ratio = maxWinrate > 0 ? run.winrate / maxWinrate : 0;
          const isSelected = run.runId === selectedRunId;

          return (
            <Pressable
              key={run.runId}
              accessibilityRole="button"
              onPress={() => setSelectedRunId(run.runId)}
              style={styles.bar}
              testID={`winai-winrate-bar-${run.runId}`}
            >
              <View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: isSelected ? theme.colors.accent : theme.colors.accentSoft,
                    height: Math.max(18, Math.round(150 * ratio)),
                    opacity: run.settledCount > 0 ? 1 : 0.28,
                    shadowColor: isSelected ? theme.colors.glow : theme.colors.transparent,
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: isSelected ? 0.35 : 0,
                    shadowRadius: 18,
                  },
                ]}
              />

              <AppText
                variant="caption"
                style={[
                  styles.label,
                  { color: isSelected ? theme.colors.textPrimary : theme.colors.textMuted },
                ]}
              >
                {`G${index + 1}`}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
