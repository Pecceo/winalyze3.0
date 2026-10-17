// File: src/modules/player/statistics/screens/PlayerStatisticsTabScreen.tsx
// Descrizione: Screen sottile per la tab Statistiche del giocatore.
// Responsabilità: Comporre i componenti UI del modulo, applicare feature flag e orchestrare il flusso.
// Utilizzo: Importato dalla route app/player/[id].tsx.

import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerStatisticsEnabled } from '@/core/flags/player';
import { useAppTheme } from '@/core/theme';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import { usePlayerPerfOpen } from '@/modules/player/performance/usePlayerPerfOpen';
import { normalizeSynopsisRole } from '@/modules/player/synopsis/utils/role';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
// SCOPE locale per analytics del modulo statistics
const SCOPE = 'Player.Statistics' as const;

import { FiltersToggle } from '../components/FiltersToggle';
import { Heatmap } from '../components/Heatmap';
import { LoadingState } from '../components/LoadingState';
import { Per90Toggle } from '../components/Per90Toggle';
import { StatsTable } from '../components/StatsTable';
import { usePlayerShotHeatmap } from '../hooks/usePlayerShotHeatmap';
import { usePlayerStatHighlights } from '../hooks/usePlayerStatHighlights';
import { usePlayerStatistics } from '../hooks/usePlayerStatistics';
import { ps, registerPlayerStatisticsI18n } from '../i18n/register';
import type { ShotCoordinate } from '../services/schemas';
import type { Suffix } from '../types';

type ShotOriginCounts = { left: number; center: number; right: number; total: number };
type ShotAreaCounts = { inside: number; outside: number; total: number };

function computeShotOrigins(shots: ShotCoordinate[]): ShotOriginCounts {
  let left = 0;
  let center = 0;
  let right = 0;
  for (const shot of shots) {
    const lateral = Number(shot.playercoordinates_y);
    if (!Number.isFinite(lateral)) continue;
    const normalized = Math.max(0, Math.min(100, lateral));
    if (normalized < 100 / 3) left += 1;
    else if (normalized < 200 / 3) center += 1;
    else right += 1;
  }
  return { left, center, right, total: left + center + right };
}

function computeShotAreas(shots: ShotCoordinate[]): ShotAreaCounts {
  let inside = 0;
  let outside = 0;
  for (const shot of shots) {
    const x = Number(shot.playercoordinates_x);
    const y = Number(shot.playercoordinates_y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const inArea = x <= 16.5 && y >= 30 && y <= 70;
    if (inArea) inside += 1;
    else outside += 1;
  }
  return { inside, outside, total: inside + outside };
}

export function PlayerStatisticsTabScreen({
  playerId,
  playerPositionName,
  playerDetailedPositionName,
  competitionScope,
}: {
  playerId: string | number;
  playerPositionName?: string | null;
  playerDetailedPositionName?: string | null;
  competitionScope?: PlayerCompetitionScope;
}) {
  registerPlayerStatisticsI18n();
  // Feature flag guard must stay outside the hook-bearing component so hooks
  // are called in the same order on every render.
  if (!isPlayerStatisticsEnabled()) {
    track(`${SCOPE}.Disabled`);
    return (
      <AppEmptyState
        title={ps('empty', 'Nessun dato disponibile')}
        testID="screen.player.statistics.disabled"
      />
    );
  }

  return (
    <EnabledPlayerStatisticsScreen
      playerId={playerId}
      playerPositionName={playerPositionName}
      playerDetailedPositionName={playerDetailedPositionName}
      competitionScope={competitionScope}
    />
  );
}

function EnabledPlayerStatisticsScreen({
  playerId,
  playerPositionName,
  playerDetailedPositionName,
  competitionScope,
}: {
  playerId: string | number;
  playerPositionName: string | null | undefined;
  playerDetailedPositionName: string | null | undefined;
  competitionScope: PlayerCompetitionScope | undefined;
}) {
  // Effetti (useEffect)
  useEffect(() => {
    track(`${SCOPE}.Opened`);
  }, []);

  // Data & stato
  const { filter, per90, suffix, row, query, actions } = usePlayerStatistics(
    playerId,
    competitionScope,
  );
  // Position e detailed_position sono il contratto ruolo già usato dal dominio Player.
  // Se entrambe sono sconosciute, il comportamento conservativo è non esporre metriche GK-only.
  const isGK = [playerPositionName, playerDetailedPositionName].some(
    (position) => normalizeSynopsisRole(position) === 'GK',
  );
  const showShotHeatmap = !isGK;
  const {
    densityPoints,
    maxDensity,
    fieldWidth,
    fieldHeight,
    rawShots,
    isLoading: heatmapLoading,
  } = usePlayerShotHeatmap(playerId, competitionScope, { enabled: showShotHeatmap });

  const theme = useAppTheme();
  const { highlightedKeys, highlightRanks } = usePlayerStatHighlights({
    playerId,
    row,
    filter,
    per90,
    isGoalkeeper: isGK,
    competitionScope,
  });
  const highlightedKeysCount = highlightedKeys.size;
  const styles = StyleSheet.create({
    areaColumnCenter: { flex: 1 },
    areaColumnLeft: { alignItems: 'flex-end', flex: 1 },
    areaColumnRight: { alignItems: 'flex-start', flex: 1 },
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    content: {
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing['6xl'],
    },
    heatmapTitle: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    heatmapWrap: { alignItems: 'center' },
    originColumn: { alignItems: 'flex-start', flex: 1 },
    originColumnCenter: { alignItems: 'center', flex: 1 },
    originColumnRight: { alignItems: 'flex-end', flex: 1 },
    originGrid: { flexDirection: 'row', marginTop: theme.spacing.md },
    originLabel: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm },
    originTextCenter: { textAlign: 'center', width: '100%' },
    originTextLeft: { textAlign: 'left', width: '100%' },
    originTextRight: { textAlign: 'right', width: '100%' },
    originValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.xs,
    },
    originWrap: { marginTop: theme.spacing.md },
    sectionHeader: { marginBottom: theme.spacing.sm, marginTop: theme.spacing.lg },
  });
  const origins = useMemo(() => computeShotOrigins(rawShots), [rawShots]);
  const areas = useMemo(() => computeShotAreas(rawShots), [rawShots]);
  const originRows = [
    { key: 'left', label: ps('heatmap.origins.left', 'Sinistra'), count: origins.left },
    { key: 'center', label: ps('heatmap.origins.center', 'Centro'), count: origins.center },
    { key: 'right', label: ps('heatmap.origins.right', 'Destra'), count: origins.right },
  ];
  const insidePercent = areas.total ? Math.round((areas.inside / areas.total) * 100) : 0;
  const insideFraction = `${areas.inside}/${areas.total}`;
  const outsidePercent = areas.total ? Math.round((areas.outside / areas.total) * 100) : 0;
  const outsideFraction = `${areas.outside}/${areas.total}`;
  const statisticsPerf = useMemo(() => {
    const status = query.isError ? 'error' : row ? 'success' : 'empty';

    return {
      metrics: {
        filter,
        highlightedKeysCount,
        isGoalkeeper: isGK,
        per90,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
        shotRowsCount: rawShots.length,
        statisticsRowsCount: row ? 1 : 0,
      },
      status,
    } as const;
  }, [
    competitionScope?.cacheKey,
    filter,
    highlightedKeysCount,
    isGK,
    per90,
    query.isError,
    rawShots.length,
    row,
  ]);

  usePlayerPerfOpen({
    analyticsEvent: 'Player.Statistics.Perf.Open',
    loading: query.isPending || heatmapLoading,
    metrics: statisticsPerf.metrics,
    scope: 'player.statistics',
    status: statisticsPerf.status,
  });

  // Render JSX
  return (
    <QueryState
      isLoading={query.isPending}
      error={query.isError ? query.error : null}
      isEmpty={!row}
      renderLoading={() => (
        <View testID="screen.player.statistics.loading">
          <LoadingState />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={ps('error.generic', 'Si è verificato un errore')}
          onRetry={() => {
            track(`${SCOPE}.Retry`);
            query.refetch();
          }}
          retryLabel={ps('retry', 'Riprova')}
          retryTestID="player.statistics.error.retry"
          testID="screen.player.statistics.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={ps('empty', 'Nessun dato disponibile')}
          actionLabel={ps('suggest.filter', 'Cambia filtro')}
          onAction={() => {
            track(`${SCOPE}.Empty.ChangeFilter`);
            actions.setFilter('all');
          }}
          secondaryActionLabel={ps('suggest.per90', 'Disattiva per90')}
          onSecondaryAction={() => {
            track(`${SCOPE}.Empty.TogglePer90`);
            actions.togglePer90();
          }}
          testID="screen.player.statistics.empty"
        />
      )}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="screen.player.statistics"
      >
        <FiltersToggle value={filter} onChange={actions.setFilter} />
        <Per90Toggle value={per90} onChange={actions.togglePer90} />
        <StatsTable
          row={row as NonNullable<typeof row>}
          suffix={suffix as Suffix}
          isGoalkeeper={isGK}
          highlightedKeys={highlightedKeys}
          highlightRanks={highlightRanks}
        />
        {showShotHeatmap ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.heatmapTitle}>{ps('heatmap.title', 'Heatmap Tiri')}</Text>
            </View>
            <View style={styles.heatmapWrap}>
              {heatmapLoading ? (
                <View testID="player.statistics.heatmap.loading">
                  <LoadingState variant="heatmap" />
                </View>
              ) : (
                <Heatmap
                  width={fieldWidth}
                  height={fieldHeight}
                  points={densityPoints}
                  maxDensity={maxDensity}
                />
              )}
            </View>
            <View style={styles.originWrap}>
              <View style={styles.originGrid}>
                {originRows.map((origin, index) => {
                  const percent = origins.total
                    ? Math.round((origin.count / origins.total) * 100)
                    : 0;
                  const fraction = `${origin.count}/${origins.total}`;
                  const columnStyle =
                    index === 0
                      ? styles.originColumn
                      : index === 1
                        ? styles.originColumnCenter
                        : styles.originColumnRight;
                  const textStyle =
                    index === 0
                      ? styles.originTextLeft
                      : index === 1
                        ? styles.originTextCenter
                        : styles.originTextRight;
                  return (
                    <View key={origin.key} style={columnStyle}>
                      <Text style={[styles.originLabel, textStyle]}>{origin.label}</Text>
                      <Text
                        style={[styles.originValue, textStyle]}
                      >{`${percent}% (${fraction})`}</Text>
                    </View>
                  );
                })}
              </View>
              <View style={styles.originGrid}>
                <View style={styles.areaColumnLeft}>
                  <Text style={[styles.originLabel, styles.originTextRight]}>
                    {ps('heatmap.area.inside', 'Dentro area')}
                  </Text>
                  <Text style={[styles.originValue, styles.originTextRight]}>
                    {`${insidePercent}% (${insideFraction})`}
                  </Text>
                </View>
                <View style={styles.areaColumnCenter} />
                <View style={styles.areaColumnRight}>
                  <Text style={[styles.originLabel, styles.originTextLeft]}>
                    {ps('heatmap.area.outside', 'Fuori area')}
                  </Text>
                  <Text style={[styles.originValue, styles.originTextLeft]}>
                    {`${outsidePercent}% (${outsideFraction})`}
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>
    </QueryState>
  );
}
