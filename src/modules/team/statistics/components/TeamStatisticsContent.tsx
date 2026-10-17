import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { hasMinimumPlayedMatches } from '@/shared/utils/minimumPlayedMatches';

import { ts } from '../i18n/register';
import type {
  Filter,
  LeagueTeamStatsRow,
  ShotCoordinate,
  ShotHeatmapMode,
  TeamStatsRow,
} from '../services/schemas';
import type { DensityPoint } from '../utils/heatmap';

import { FiltersToggle } from './FiltersToggle';
import type { ShotMapMode } from './Heatmap';
import { ShotSummary } from './ShotSummary';
import { StatsTable } from './StatsTable';
import { TeamShotMap } from './TeamShotMap';

type TeamStatisticsContentProps = {
  densityPoints: DensityPoint[];
  fieldHeight: number;
  fieldWidth: number;
  filter: Filter;
  heatmapError: boolean;
  heatmapLoading: boolean;
  heatmapMode: ShotHeatmapMode;
  leagueStats: LeagueTeamStatsRow[];
  maxDensity: number;
  onFilterChange: (filter: Filter) => void;
  onHeatmapModeChange: (mode: ShotHeatmapMode) => void;
  onHeatmapRetry: () => void;
  onShotViewChange: (view: ShotMapMode) => void;
  rawShots: ShotCoordinate[];
  shotDots: Array<{ isGoal: boolean; key: string; x: number; xg: number | null; y: number }>;
  shotView: ShotMapMode;
  stats: TeamStatsRow | null;
  teamId: string;
};

export function TeamStatisticsContent({
  densityPoints,
  fieldHeight,
  fieldWidth,
  filter,
  heatmapError,
  heatmapLoading,
  heatmapMode,
  leagueStats,
  maxDensity,
  onFilterChange,
  onHeatmapModeChange,
  onHeatmapRetry,
  onShotViewChange,
  rawShots,
  shotDots,
  shotView,
  stats,
  teamId,
}: TeamStatisticsContentProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    gatedText: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    scrollContent: { padding: theme.spacing.lg, paddingBottom: theme.spacing['6xl'] },
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      testID="screen.team.statistics"
    >
      <FiltersToggle value={filter} onChange={onFilterChange} />
      {hasMinimumPlayedMatches(stats?.matches_played) ? (
        <StatsTable stats={stats} teamId={teamId} leagueStats={leagueStats} />
      ) : (
        <View testID="team.statistics.stats.gated">
          <Text style={styles.gatedText}>
            {ts(
              'minimumMatches.hint',
              'Le statistiche saranno disponibili dopo almeno 3 partite giocate.',
            )}
          </Text>
        </View>
      )}
      <TeamShotMap
        densityPoints={densityPoints}
        fieldHeight={fieldHeight}
        fieldWidth={fieldWidth}
        heatmapMode={heatmapMode}
        isError={heatmapError}
        isLoading={heatmapLoading}
        maxDensity={maxDensity}
        onHeatmapModeChange={onHeatmapModeChange}
        onRetry={onHeatmapRetry}
        onShotViewChange={onShotViewChange}
        shotDots={shotDots}
        shotView={shotView}
      />
      {!heatmapError ? <ShotSummary mode={heatmapMode} shots={rawShots} /> : null}
    </ScrollView>
  );
}
