// File: src/modules/match/upcoming/officials/screen/OfficialsTabScreen.tsx
// Descrizione: Schermo sottile per la tab "Officials" del pre-partita.
// Responsabilita: Gestire flag e orchestrare componenti presentazionali (Formations, Unavailable).
// Utilizzo: Route di match upcoming -> compone OfficialFormationsCard + UnavailablePlayersCard.

import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { track } from '@/core/analytics';
import { isMatchPreMatchOfficialsEnabled } from '@/core/flags';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { OfficialFormationsCard } from '../components/OfficialFormationsCard';
import { UnavailablePlayersCard } from '../components/UnavailablePlayersCard';
import { useOfficialFormations } from '../hooks/useOfficialFormations';
import { useUnavailablePlayers } from '../hooks/useUnavailablePlayers';
import { of, registerOfficialsI18n } from '../i18n/register';
import type { MatchDataShape, TeamsOverride } from '../types';

export type OfficialsTabScreenProps = {
  matchData: MatchDataShape;
  teams?: TeamsOverride;
};

function getFormationsTitle(status: ReturnType<typeof useOfficialFormations>['status']) {
  switch (status) {
    case 'official':
      return of('status.official', 'Formazione ufficiale');
    case 'probable':
      return of('status.probable', 'Probabili formazioni');
    case 'estimated':
      return of('status.estimated', 'Formazione stimata');
    default:
      return undefined;
  }
}

function deriveOfficialsViewState({
  formationsError,
  formationsHasData,
  formationsIsEmpty,
  formationsLoading,
  unavailableError,
  unavailableIsEmpty,
}: {
  formationsError: unknown;
  formationsHasData: boolean;
  formationsIsEmpty: boolean;
  formationsLoading: boolean;
  unavailableError: string | null;
  unavailableIsEmpty: boolean;
}) {
  const shouldShowInitialLoader = formationsLoading && !formationsHasData;
  const fatalError = formationsError;
  return {
    fatalError,
    isContentEmpty:
      !shouldShowInitialLoader && !fatalError && formationsIsEmpty && unavailableIsEmpty,
    nonBlockingUnavailableError: fatalError ? null : unavailableError,
    shouldShowInitialLoader,
  };
}

function getOfficialsPerfStatus(
  enabled: boolean,
  fatalError: unknown,
  isContentEmpty: boolean,
): MatchPerfStatus {
  if (!enabled) return 'disabled';
  if (fatalError) return 'error';
  return isContentEmpty ? 'empty' : 'success';
}

export function OfficialsTabScreen({ matchData, teams }: OfficialsTabScreenProps) {
  registerOfficialsI18n();
  const matchScroll = useMatchTabScroll('officials');
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        container: { padding: theme.spacing.lg },
        scroll: { backgroundColor: theme.colors.transparent, flex: 1 },
        scrollContent: { paddingBottom: theme.spacing.xl },
      }) as const,
    [theme],
  );

  const enabled = isMatchPreMatchOfficialsEnabled();

  useEffect(() => {
    track('Match.PreMatch.Officials.Opened', {
      matchId: matchData.id,
      homeTeamId: teams?.homeTeamId ?? matchData.home_team_id,
      awayTeamId: teams?.awayTeamId ?? matchData.away_team_id,
    });
  }, [
    matchData.id,
    matchData.home_team_id,
    matchData.away_team_id,
    teams?.homeTeamId,
    teams?.awayTeamId,
  ]);

  useEffect(() => {
    if (enabled) return;
    logger.info('Officials.Disabled');
    track('Match.PreMatch.Officials.Disabled', { matchId: matchData.id });
  }, [enabled, matchData.id]);

  const {
    loading: formationsLoading,
    error: formationsError,
    isOfficialLineup,
    status: lineupStatus,
    hasData: formationsHasData,
    isEmpty: formationsIsEmpty,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    homeUnavailableIds,
    awayUnavailableIds,
    homeReplacedIds,
    awayReplacedIds,
    refetch: refetchFormations,
  } = useOfficialFormations({ enabled, matchData, teams });

  const {
    loading: unavailableLoading,
    error: unavailableError,
    hasData: unavailableHasData,
    isEmpty: unavailableIsEmpty,
    home,
    away,
    refetch: refetchUnavailable,
  } = useUnavailablePlayers({
    enabled,
    matchId: matchData.id,
    homeId: teams?.homeTeamId ?? matchData.home_team_id,
    awayId: teams?.awayTeamId ?? matchData.away_team_id,
  });

  const onPlayerPress = useCallback(
    (pid: string | number) => {
      const isFT = (matchData.status ?? '').toUpperCase() === 'FT';
      track('Match.PreMatch.Officials.Player.Pressed', {
        matchId: matchData.id,
        playerId: pid,
        isFT,
      });
      router.push(`/player/${pid}`);
    },
    [matchData.id, matchData.status],
  );

  const formationsTitle = getFormationsTitle(lineupStatus);
  const { fatalError, isContentEmpty, nonBlockingUnavailableError, shouldShowInitialLoader } =
    deriveOfficialsViewState({
      formationsError,
      formationsHasData,
      formationsIsEmpty,
      formationsLoading,
      unavailableError,
      unavailableIsEmpty,
    });
  const onRetry = useCallback(() => {
    track('Match.PreMatch.Officials.Retry', { matchId: matchData.id });
    refetchFormations();
    refetchUnavailable();
  }, [matchData.id, refetchFormations, refetchUnavailable]);

  useEffect(() => {
    if (!shouldShowInitialLoader && !fatalError) {
      const hc = homePlayers.length;
      const ac = awayPlayers.length;
      track('Match.PreMatch.Officials.Rendered', {
        matchId: matchData.id,
        official: isOfficialLineup,
        homeCount: hc,
        awayCount: ac,
        unavailableCount: (home?.length ?? 0) + (away?.length ?? 0),
        formationsHasData,
        unavailableHasData,
      });
    }
  }, [
    shouldShowInitialLoader,
    fatalError,
    isOfficialLineup,
    homePlayers.length,
    awayPlayers.length,
    home?.length,
    away?.length,
    matchData.id,
    formationsHasData,
    unavailableHasData,
  ]);
  const perfMetrics = useMemo(
    () => ({
      awayPlayersCount: awayPlayers.length,
      homePlayersCount: homePlayers.length,
      isOfficialLineup,
      officialsCount: homePlayers.length + awayPlayers.length,
      unavailablePlayersCount: (home?.length ?? 0) + (away?.length ?? 0),
    }),
    [away?.length, awayPlayers.length, home?.length, homePlayers.length, isOfficialLineup],
  );
  const perfStatus = getOfficialsPerfStatus(enabled, fatalError, isContentEmpty);
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Officials.Perf.Open',
    loading: enabled ? formationsLoading || unavailableLoading : false,
    metrics: perfMetrics,
    resetKey: matchData.id,
    scope: 'match.upcoming.officials',
    status: perfStatus,
  });

  if (!enabled) {
    return (
      <AppEmptyState
        title={of('disabled', 'Funzione temporaneamente disabilitata')}
        testID="screen.match.officials.disabled"
      />
    );
  }

  return (
    <QueryState
      isLoading={shouldShowInitialLoader}
      error={fatalError ? new Error('match.officials') : null}
      isEmpty={isContentEmpty}
      renderLoading={() => (
        <View testID="screen.match.officials.loading">
          <LoadingState message={of('loading.lineups', 'Caricamento formazioni...')} />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={of('error.generic', 'Si è verificato un errore')}
          onRetry={onRetry}
          retryLabel={of('retry', 'Riprova')}
          retryTestID="match.officials.error.retry"
          testID="screen.match.officials.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={of('empty', 'Dati non disponibili per questa partita')}
          testID="screen.match.officials.empty"
        />
      )}
    >
      <ScrollView
        {...matchScroll}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        testID="screen.match.officials"
      >
        <View style={styles.container}>
          <OfficialFormationsCard
            title={formationsTitle}
            isOfficialLineup={isOfficialLineup}
            homePlayers={homePlayers}
            awayPlayers={awayPlayers}
            homeFormation={homeFormation}
            awayFormation={awayFormation}
            homeTeamLogo={matchData.home_team?.logo ?? teams?.homeTeam?.logo}
            awayTeamLogo={matchData.away_team?.logo ?? teams?.awayTeam?.logo}
            onPlayerPress={onPlayerPress}
            homeUnavailableIds={homeUnavailableIds}
            awayUnavailableIds={awayUnavailableIds}
            homeReplacedIds={homeReplacedIds}
            awayReplacedIds={awayReplacedIds}
          />

          <UnavailablePlayersCard
            matchId={matchData.id}
            homeTeamLogo={matchData.home_team?.logo ?? teams?.homeTeam?.logo}
            awayTeamLogo={matchData.away_team?.logo ?? teams?.awayTeam?.logo}
            home={home}
            away={away}
            loading={unavailableLoading}
            error={nonBlockingUnavailableError}
            onRetry={nonBlockingUnavailableError ? onRetry : undefined}
          />
        </View>
      </ScrollView>
    </QueryState>
  );
}
