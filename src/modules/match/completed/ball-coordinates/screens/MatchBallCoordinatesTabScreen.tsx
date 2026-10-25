// File: src/modules/match/completed/ball-coordinates/screens/MatchBallCoordinatesTabScreen.tsx
// Descrizione: Tab "Ball Coordinates" (shot map) per match completati.
// Responsabilità: Orchestrare flag/analytics/stati e comporre sintesi + mappa tiri + vista porta.

import React, { useEffect, useMemo } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';

import { track } from '@/core/analytics';
import { isMatchCompletedBallCoordinatesEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { GoalView } from '../components/GoalView';
import { LoadingState } from '../components/LoadingState';
import { PitchShotMap } from '../components/PitchShotMap';
import { ShotDetailsModal } from '../components/ShotDetailsModal';
import { ShotLegend } from '../components/ShotLegend';
import { ShotSummaryBand } from '../components/ShotSummaryBand';
import { ShotViewToggle } from '../components/ShotViewToggle';
import { TeamFilterChips } from '../components/TeamFilterChips';
import { useBallCoordinates } from '../hooks/useBallCoordinates';
import { useShotDetails } from '../hooks/useShotDetails';
import { bc, registerBallCoordinatesI18n } from '../i18n/register';
import type { MatchBallCoordinatesTabProps } from '../types';
import { GOAL_BACKGROUND_ASPECT_RATIO } from '../utils/field';

const EMPTY_SUMMARY = { shots: 0, onTarget: 0, goals: 0, xg: 0, xgot: 0 } as const;
const NOOP = () => undefined;

function normalizeBallCoordinates(value: ReturnType<typeof useBallCoordinates>) {
  return {
    filter: value?.filter ?? 'home',
    isEmpty: Boolean(value?.isEmpty),
    isError: Boolean(value?.isError),
    isLoading: Boolean(value?.isLoading),
    refetch: value?.refetch ?? NOOP,
    setFilter: value?.setFilter ?? NOOP,
    setView: value?.setView ?? NOOP,
    shots: Array.isArray(value?.shots) ? value.shots : [],
    summaryAway: value?.summaryAway ?? EMPTY_SUMMARY,
    summaryHome: value?.summaryHome ?? EMPTY_SUMMARY,
    tableMissing: Boolean(value?.tableMissing),
    view: value?.view ?? 'pitch',
  } as const;
}

export function MatchBallCoordinatesTabScreen({
  fixtureId,
  homeTeam,
  awayTeam,
}: MatchBallCoordinatesTabProps) {
  registerBallCoordinatesI18n();
  const matchScroll = useMatchTabScroll('coordinates');
  const theme = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const enabled = isMatchCompletedBallCoordinatesEnabled();
  const containerPadding = theme.spacing.lg;
  const fieldWidth = Math.max(260, Math.min(420, windowWidth - containerPadding * 2));
  const pitchHeight = Math.round(fieldWidth * 1.15);
  const goalHeight = Math.round(fieldWidth / GOAL_BACKGROUND_ASPECT_RATIO);

  const styles = useMemo(
    () =>
      ({
        container: {
          backgroundColor: theme.colors.transparent,
          gap: theme.spacing.md,
          padding: containerPadding,
        },
        fieldWrapper: { alignItems: 'center', justifyContent: 'center' },
      }) as const,
    [containerPadding, theme],
  );

  useEffect(() => {
    track(
      enabled
        ? 'Match.Completed.BallCoordinates.Opened'
        : 'Match.Completed.BallCoordinates.Disabled',
      { fixtureId: String(fixtureId) },
    );
  }, [enabled, fixtureId]);

  const ballCoordinates = normalizeBallCoordinates(
    useBallCoordinates({
      enabled,
      fixtureId,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
    }),
  );

  const details = useShotDetails(fixtureId);

  const {
    filter,
    isEmpty,
    isError,
    isLoading,
    refetch,
    setFilter,
    setView,
    shots,
    tableMissing,
    view,
  } = ballCoordinates;
  const isEmptyState = tableMissing || isEmpty;

  const homeName = homeTeam.name?.trim() || bc('filters.home', 'Casa');
  const awayName = awayTeam.name?.trim() || bc('filters.away', 'Trasferta');
  const { summaryAway, summaryHome } = ballCoordinates;

  if (!enabled) {
    return (
      <View style={styles.container} testID="screen.match.coordinates.disabled">
        <AppEmptyState
          title={bc('disabled')}
          subtitle={bc('disabledSubtitle', 'Funzione in arrivo')}
        />
      </View>
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? new Error('match.ballCoordinates') : null}
      isEmpty={isEmptyState}
      renderLoading={() => (
        <View style={styles.container} testID="screen.match.coordinates.loading">
          <LoadingState label={bc('loading')} />
        </View>
      )}
      renderError={() => (
        <View style={styles.container} testID="screen.match.coordinates.error">
          <AppErrorState
            title={bc('error.generic')}
            subtitle={bc('error.tryAgain', '')}
            onRetry={() => void refetch()}
            retryLabel={bc('error.retry', 'Riprova')}
            retryTestID="match.coordinates.error.retry"
            testID="match.coordinates.error.state"
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={styles.container} testID="screen.match.coordinates.empty">
          {tableMissing ? (
            <AppEmptyState
              title={bc('tableMissing.title')}
              subtitle={bc('tableMissing.subtitle', '')}
              testID="match.coordinates.tableMissing"
            />
          ) : (
            <AppEmptyState title={bc('empty')} testID="match.coordinates.empty" />
          )}
        </View>
      )}
    >
      <ScrollView
        {...matchScroll}
        contentContainerStyle={styles.container}
        testID="screen.match.coordinates"
      >
        <ShotSummaryBand
          home={{ name: homeName, summary: summaryHome }}
          away={{ name: awayName, summary: summaryAway }}
        />

        <TeamFilterChips
          filter={filter}
          onChange={setFilter}
          homeLogo={homeTeam.logo ?? null}
          awayLogo={awayTeam.logo ?? null}
          homeName={homeName}
          awayName={awayName}
        />

        <ShotViewToggle value={view} onChange={setView} />

        <View style={styles.fieldWrapper}>
          {view === 'pitch' ? (
            <PitchShotMap
              width={fieldWidth}
              height={pitchHeight}
              shots={shots}
              onSelect={details.open}
              resetKey={`${filter}:${view}`}
              detailsVisible={details.visible}
            />
          ) : (
            <GoalView
              width={fieldWidth}
              height={goalHeight}
              shots={shots}
              onSelect={details.open}
              resetKey={`${filter}:${view}`}
              detailsVisible={details.visible}
            />
          )}
        </View>

        <ShotLegend />

        <ShotDetailsModal visible={details.visible} shot={details.shot} onClose={details.close} />
      </ScrollView>
    </QueryState>
  );
}
