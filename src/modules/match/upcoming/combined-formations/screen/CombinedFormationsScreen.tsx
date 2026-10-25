// File: src/modules/match/upcoming/combined-formations/screen/CombinedFormationsScreen.tsx
// Descrizione: Schermata Duelli (pre-match): metriche, arbitro, campo dei duelli,
//   pannello props del giocatore selezionato e migliori spunti del match.
// Responsabilità: Orchestrare hook e componenti presentazionali; gestire stati query.
// Utilizzo: Richiamata dalla route di match upcoming (tab Duelli).

import React, { useCallback, useEffect, useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/core/analytics';
import { isMatchPreMatchCombinedFormationsEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import {
  Field,
  LoadingState,
  MetricPills,
  PlayerPropPanel,
  RefereeCard,
  TopAngles,
} from '../components';
import { useCombinedFormations } from '../hooks/useCombinedFormations';
import { cf, registerMatchCombinedFormationsI18n } from '../i18n/register';

// Contratto minimo: accetta matchData via props come gli altri tab/screen del match
export type CombinedFormationsScreenProps = {
  matchData: {
    id: string | number;
    league_id?: string | number | null;
    season_id?: string | number | null;
    home_team_id: string | number;
    away_team_id: string | number;
    status?: string;
    date?: string | null;
    home_team?: { logo?: string | null; image_path?: string | null } | null;
    away_team?: { logo?: string | null; image_path?: string | null } | null;
    home_team_logo?: string | null;
    away_team_logo?: string | null;
  };
};

function resolvePerfStatus({
  enabled,
  error,
  hasData,
  isEmpty,
}: {
  enabled: boolean;
  error: unknown;
  hasData: boolean;
  isEmpty: boolean;
}): MatchPerfStatus {
  if (!enabled) return 'disabled';
  if (error) return 'error';
  if (isEmpty || !hasData) return 'empty';
  return 'success';
}

function resolveLineupStatusTitle(lineupStatus: string | null | undefined): string | null {
  if (lineupStatus === 'official') return cf('status.official', 'Formazione ufficiale');
  if (lineupStatus === 'probable') return cf('status.probable', 'Probabili formazioni');
  if (lineupStatus === 'estimated') return cf('status.estimated', 'Formazione stimata');
  return null;
}

function resolveTeamLogo(
  team: { logo?: string | null; image_path?: string | null } | null | undefined,
  fallback?: string | null,
) {
  return team?.logo ?? team?.image_path ?? fallback;
}

export const CombinedFormationsScreen: React.FC<CombinedFormationsScreenProps> = ({
  matchData,
}) => {
  registerMatchCombinedFormationsI18n();
  const matchScroll = useMatchTabScroll('duels');
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const enabled = isMatchPreMatchCombinedFormationsEnabled();

  const {
    loading,
    error,
    hasData,
    isEmpty,
    statsReady,
    lineupStatus,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    activeMetric,
    setActiveMetric,
    selectedPlayer,
    onPlayerPress,
    selectPlayerById,
    nearbyPlayers,
    getPlayerPosition,
    selectedProps,
    selectedDuels,
    selectedPositionGroup,
    referee,
    angles,
  } = useCombinedFormations({ enabled, matchData });

  useEffect(() => {
    track('Match.PreMatch.Combined.Opened', { matchId: matchData.id });
  }, [matchData.id]);

  const perfMetrics = useMemo(
    () => ({
      awayPlayersCount: awayPlayers.length,
      anglesCount: angles.length,
      hasReferee: Boolean(referee),
      homePlayersCount: homePlayers.length,
      playersCount: homePlayers.length + awayPlayers.length,
      statsReady,
    }),
    [awayPlayers.length, angles.length, referee, homePlayers.length, statsReady],
  );
  const perfStatus = resolvePerfStatus({ enabled, error, hasData, isEmpty });
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.CombinedFormations.Perf.Open',
    loading: enabled ? loading : false,
    metrics: perfMetrics,
    resetKey: matchData.id,
    scope: 'match.upcoming.combinedFormations',
    status: perfStatus,
  });

  const onAnglePress = useCallback(
    (playerId: string) => {
      track('Match.PreMatch.Combined.Angle.Pressed', { matchId: matchData.id, playerId });
      selectPlayerById(playerId);
    },
    [matchData.id, selectPlayerById],
  );

  const onFieldPlayerPress = useCallback(
    (player: Parameters<typeof onPlayerPress>[0]) => {
      track('Match.PreMatch.Combined.Player.Pressed', {
        matchId: matchData.id,
        playerId: player.id,
        metric: activeMetric,
      });
      onPlayerPress(player);
    },
    [matchData.id, activeMetric, onPlayerPress],
  );

  const selectedSide: 'home' | 'away' =
    String(selectedPlayer?.team_id) === String(matchData.home_team_id) ? 'home' : 'away';
  const statusTitle = resolveLineupStatusTitle(lineupStatus);

  if (!enabled) {
    return (
      <View style={styles.disabledWrap} testID="screen.match.combinedFormations.disabled">
        <Text style={styles.disabledText}>{cf('disabled', 'Funzionalità disabilitata')}</Text>
      </View>
    );
  }

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={isEmpty || !hasData}
      renderLoading={() => (
        <View testID="screen.match.combinedFormations.loading">
          <LoadingState />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          testID="screen.match.combinedFormations.error"
          title={
            typeof error === 'string' ? error : cf('error_generic', 'Si è verificato un errore')
          }
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={cf('empty', 'Nessun dato disponibile')}
          testID="screen.match.combinedFormations.empty"
        />
      )}
    >
      <SafeAreaView style={styles.safeArea} testID="screen.match.combinedFormations">
        <ScrollView
          {...matchScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          testID="match.combinedFormations.scroll"
        >
          <MetricPills active={activeMetric} onChange={setActiveMetric} />

          <RefereeCard referee={referee} />

          {statusTitle ? <Text style={styles.statusTitle}>{statusTitle}</Text> : null}

          <Field
            homeFormation={homeFormation}
            awayFormation={awayFormation}
            homePlayers={homePlayers}
            awayPlayers={awayPlayers}
            homeTeamLogo={resolveTeamLogo(matchData.home_team, matchData.home_team_logo)}
            awayTeamLogo={resolveTeamLogo(matchData.away_team, matchData.away_team_logo)}
            selectedPlayer={selectedPlayer}
            nearbyPlayers={nearbyPlayers}
            getPlayerPosition={getPlayerPosition}
            onPlayerPress={onFieldPlayerPress}
          />

          {selectedPlayer && selectedProps ? (
            <PlayerPropPanel
              player={selectedPlayer}
              side={selectedSide}
              metric={activeMetric}
              metricProps={selectedProps}
              duels={selectedDuels}
              positionGroup={selectedPositionGroup}
            />
          ) : (
            <Text style={styles.hint}>
              {cf('select_player', 'Tocca un giocatore per l’analisi del duello')}
            </Text>
          )}

          <TopAngles angles={angles} statsReady={statsReady} onAnglePress={onAnglePress} />
        </ScrollView>
      </SafeAreaView>
    </QueryState>
  );
};

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    disabledText: {
      color: theme.colors.textMuted,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.md,
    },
    disabledWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    hint: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    },
    safeArea: {
      backgroundColor: theme.colors.transparent,
      flex: 1,
    },
    scrollContent: {
      padding: theme.spacing.md,
      paddingBottom: theme.spacing.xl,
    },
    statusTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      letterSpacing: 0.5,
      marginBottom: theme.spacing.md,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
  }) as const;
