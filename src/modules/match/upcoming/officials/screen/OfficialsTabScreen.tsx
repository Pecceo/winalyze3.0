// File: src/modules/match/upcoming/officials/screen/OfficialsTabScreen.tsx
// Descrizione: Schermo sottile per la tab "Officials" del pre-partita.
// Responsabilità: Gestire flag e orchestrare componenti presentazionali (Formations, Unavailable, Modal).
// Utilizzo: Route di match upcoming -> compone OfficialFormationsCard + UnavailablePlayersCard + PlayerStatsModal.

// Import librerie di base
import { router } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { isMatchPreMatchOfficialsEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { logger } from '@/core/logger/logger';

import { LoadingState } from '../components/LoadingState';
import { OfficialFormationsCard } from '../components/OfficialFormationsCard';
import { PlayerStatsModal } from '../components/PlayerStatsModal';
import { UnavailablePlayersCard } from '../components/UnavailablePlayersCard';
import { OFFICIALS_COLORS, OFFICIALS_SPACING } from '../constants/ui';
import { useOfficialFormations } from '../hooks/useOfficialFormations';
import { usePlayerStatsModal } from '../hooks/usePlayerStatsModal';
import { useUnavailablePlayers } from '../hooks/useUnavailablePlayers';
import { of, registerOfficialsI18n } from '../i18n/register';
import type { MatchDataShape, TeamsOverride } from '../types';

export type OfficialsTabScreenProps = {
  matchData: MatchDataShape;
  teams?: TeamsOverride;
};

export function OfficialsTabScreen({ matchData, teams }: OfficialsTabScreenProps) {
  // Registra risorse i18n del modulo
  registerOfficialsI18n();
  const enabled = isMatchPreMatchOfficialsEnabled();
  if (!enabled) {
    logger.info('Officials.Disabled');
    track('Match.PreMatch.Officials.Disabled', { matchId: matchData.id });
    return (
      <AppEmptyState title={of('disabled', 'Funzione temporaneamente disabilitata')} />
    );
  }

  // Effetti (useEffect): analytics Opened una sola volta all'apertura
  useEffect(() => {
    track('Match.PreMatch.Officials.Opened', {
      matchId: matchData.id,
      homeTeamId: teams?.homeTeamId ?? matchData.home_team_id,
      awayTeamId: teams?.awayTeamId ?? matchData.away_team_id,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    loading: formationsLoading,
    error: formationsError,
    isOfficialLineup,
    hasData: formationsHasData,
    isEmpty: formationsIsEmpty,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    refetch: refetchFormations,
  } = useOfficialFormations({ matchData, teams });

  const {
    loading: unavailableLoading,
    error: unavailableError,
    hasData: unavailableHasData,
    isEmpty: unavailableIsEmpty,
    home,
    away,
    refetch: refetchUnavailable,
  } = useUnavailablePlayers({
    matchId: matchData.id,
    homeId: teams?.homeTeamId ?? matchData.home_team_id,
    awayId: teams?.awayTeamId ?? matchData.away_team_id,
  });

  const statsModal = usePlayerStatsModal(matchData.id, {
    isFT: (matchData.status ?? '').toUpperCase() === 'FT',
  });

  const onPlayerPress = useCallback(
    (pid: string | number) => {
      const isFT = (matchData.status ?? '').toUpperCase() === 'FT';
      track('Match.PreMatch.Officials.Player.Pressed', {
        matchId: matchData.id,
        playerId: pid,
        isFT,
      });
      if (isFT) statsModal.onOpen(pid);
      else router.push(`/player/${pid}`);
    },
    [matchData.id, matchData.status, statsModal],
  );

  const shouldShowInitialLoader = formationsLoading && !formationsHasData;
  const fatalError = formationsError;
  const nonBlockingUnavailableError = !fatalError ? unavailableError : null;
  const isContentEmpty =
    !shouldShowInitialLoader && !fatalError && formationsIsEmpty && unavailableIsEmpty;

  const onRetry = useCallback(() => {
    track('Match.PreMatch.Officials.Retry', { matchId: matchData.id });
    refetchFormations();
    refetchUnavailable();
  }, [matchData.id, refetchFormations, refetchUnavailable]);

  // Effetti: analytics Rendered — deve essere dichiarato prima dei return condizionali
  // per non cambiare l'ordine degli hook tra i render.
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  return (
    <QueryState
      isLoading={shouldShowInitialLoader}
      error={fatalError ? new Error('match.officials') : null}
      isEmpty={isContentEmpty}
      renderLoading={() => (
        <LoadingState message={of('loading.lineups', 'Caricamento formazioni...')} />
      )}
      renderError={() => (
        <AppErrorState
          title={of('error.generic', 'Si è verificato un errore')}
          onRetry={onRetry}
          retryLabel={of('retry', 'Riprova')}
        />
      )}
      renderEmpty={() => (
        <AppEmptyState title={of('empty', 'Dati non disponibili per questa partita')} />
      )}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <OfficialFormationsCard
            isOfficialLineup={isOfficialLineup}
            homePlayers={homePlayers}
            awayPlayers={awayPlayers}
            homeFormation={homeFormation}
            awayFormation={awayFormation}
            homeTeamLogo={matchData.home_team?.logo ?? teams?.homeTeam?.logo}
            awayTeamLogo={matchData.away_team?.logo ?? teams?.awayTeam?.logo}
          onPlayerPress={onPlayerPress}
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
      <PlayerStatsModal
        open={statsModal.open}
        loading={statsModal.loading}
        data={statsModal.data}
        error={statsModal.error}
        onClose={statsModal.onClose}
      />
      </ScrollView>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { padding: OFFICIALS_SPACING.lg },
  scroll: { backgroundColor: OFFICIALS_COLORS.background, flex: 1 },
  scrollContent: { paddingBottom: OFFICIALS_SPACING.xl },
});
