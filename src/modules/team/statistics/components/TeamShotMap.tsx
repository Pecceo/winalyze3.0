import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { ShotHeatmapMode } from '../services/schemas';
import type { DensityPoint } from '../utils/heatmap';

import type { ShotMapMode } from './Heatmap';
import { Heatmap } from './Heatmap';
import { HeatmapLegend } from './HeatmapLegend';
import { LoadingState } from './LoadingState';
import { SegmentedToggle } from './SegmentedToggle';

type TeamShotMapProps = {
  densityPoints: DensityPoint[];
  fieldHeight: number;
  fieldWidth: number;
  heatmapMode: ShotHeatmapMode;
  isError: boolean;
  isLoading: boolean;
  maxDensity: number;
  onHeatmapModeChange: (mode: ShotHeatmapMode) => void;
  onRetry: () => void;
  onShotViewChange: (view: ShotMapMode) => void;
  shotDots: Array<{ isGoal: boolean; key: string; x: number; xg: number | null; y: number }>;
  shotView: ShotMapMode;
};

export function TeamShotMap({
  densityPoints,
  fieldHeight,
  fieldWidth,
  heatmapMode,
  isError,
  isLoading,
  maxDensity,
  onHeatmapModeChange,
  onRetry,
  onShotViewChange,
  shotDots,
  shotView,
}: TeamShotMapProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    errorAction: { alignItems: 'center', paddingVertical: theme.spacing.lg },
    errorText: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    retryText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    title: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.6,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    titleSection: { marginBottom: theme.spacing.sm, marginTop: theme.spacing.lg },
    toggleBottom: { marginBottom: theme.spacing.sm },
    toggleTop: { marginTop: theme.spacing.sm },
    wrap: { alignItems: 'center' },
  });

  return (
    <>
      <View style={styles.titleSection}>
        <Text style={styles.title}>
          {heatmapMode === 'against'
            ? ts('heatmap.titleAgainst', 'Shotmap tiri subiti')
            : ts('heatmap.titleFor', 'Shotmap tiri effettuati')}
        </Text>
        <View style={styles.toggleTop}>
          <SegmentedToggle
            value={heatmapMode}
            onChange={onHeatmapModeChange}
            options={[
              { value: 'for', label: ts('heatmap.modes.for', 'Effettuati') },
              { value: 'against', label: ts('heatmap.modes.against', 'Subiti') },
            ]}
            testID="team.statistics.shotmap.mode"
            chipTestID={(mode) => `team.statistics.shotmap.mode.${mode}`}
          />
        </View>
      </View>
      <View style={styles.wrap}>
        {isLoading ? (
          <View testID="team.statistics.heatmap.loading">
            <LoadingState variant="heatmap" />
          </View>
        ) : isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={onRetry}
            style={styles.errorAction}
            testID="team.statistics.heatmap.retry"
          >
            <Text style={styles.errorText}>{ts('heatmap.error', 'Shotmap non disponibile')}</Text>
            <Text style={styles.retryText}>{ts('retry', 'Riprova')}</Text>
          </Pressable>
        ) : (
          <>
            <View style={styles.toggleBottom}>
              <SegmentedToggle
                value={shotView}
                onChange={onShotViewChange}
                options={[
                  { value: 'dots', label: ts('heatmap.view.dots', 'Tiri e gol') },
                  { value: 'heatmap', label: ts('heatmap.view.heatmap', 'Densità') },
                ]}
                testID="team.statistics.shotmap.view"
                chipTestID={(view) => `team.statistics.shotmap.view.${view}`}
              />
            </View>
            <Heatmap
              width={fieldWidth}
              height={fieldHeight}
              mode={shotView}
              points={densityPoints}
              maxDensity={maxDensity}
              shotDots={shotDots}
            />
            <HeatmapLegend mode={shotView} />
          </>
        )}
      </View>
    </>
  );
}
