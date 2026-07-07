// File: src/modules/match/upcoming/combined-formations/screen/CombinedFormationsScreen.tsx
// Descrizione: Schermata combined-formations (pre-match) che orchestra controlli, campo e previsioni.
// Responsabilità: Delegare a hook e componenti il caricamento e mostrare stati di errore/loading.
// Utilizzo: Richiamata dalla route di match upcoming.

// Import librerie di base
import React, { useEffect, useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/core/analytics';
import { isMatchPreMatchCombinedFormationsEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { ControlCard, Field, LoadingState } from '../components';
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
    home_team?: { logo?: string | null; image_path?: string | null } | null;
    away_team?: { logo?: string | null; image_path?: string | null } | null;
    home_team_logo?: string | null;
    away_team_logo?: string | null;
  };
};

export const CombinedFormationsScreen: React.FC<CombinedFormationsScreenProps> = ({
  matchData,
}) => {
  registerMatchCombinedFormationsI18n();
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const enabled = isMatchPreMatchCombinedFormationsEnabled();

  const {
    loading,
    error,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    onPlayerPress,
    selectedPlayer,
    activeStatType,
    setActiveStatType,
    isX90Mode,
    setIsX90Mode,
    nearbyPlayers,
    getPlayerPosition,
    getStatValue,
    getOpponentStatValue,
    hasData,
    hasStatsData,
    isEmpty,
    statsReady,
  } = useCombinedFormations({ enabled, matchData });

  useEffect(() => {
    track('Match.PreMatch.Combined.Opened', { matchId: matchData.id });
  }, [matchData.id]);
  const perfMetrics = useMemo(
    () => ({
      awayPlayersCount: awayPlayers.length,
      formationSectionsCount: Number(homePlayers.length > 0) + Number(awayPlayers.length > 0),
      hasStatsData,
      homePlayersCount: homePlayers.length,
      playersCount: homePlayers.length + awayPlayers.length,
      statsReady,
    }),
    [awayPlayers.length, hasStatsData, homePlayers.length, statsReady],
  );
  const perfStatus: MatchPerfStatus = !enabled
    ? 'disabled'
    : error
      ? 'error'
      : isEmpty || !hasData
        ? 'empty'
        : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.CombinedFormations.Perf.Open',
    loading: enabled ? loading : false,
    metrics: perfMetrics,
    resetKey: matchData.id,
    scope: 'match.upcoming.combinedFormations',
    status: perfStatus,
  });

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
            typeof error === 'string' ? error : cf('error.generic', 'Si è verificato un errore')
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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          testID="match.combinedFormations.scroll"
        >
          {!statsReady || !hasStatsData ? (
            <View style={styles.infoBar}>
              <Text style={styles.infoText}>
                {cf(
                  'stats_unavailable',
                  'Statistiche limitate: alcuni valori potrebbero non essere disponibili.',
                )}
              </Text>
            </View>
          ) : null}

          <Field
            homeFormation={homeFormation}
            awayFormation={awayFormation}
            homePlayers={homePlayers}
            awayPlayers={awayPlayers}
            homeTeamLogo={
              matchData.home_team?.logo ??
              matchData.home_team?.image_path ??
              matchData.home_team_logo
            }
            awayTeamLogo={
              matchData.away_team?.logo ??
              matchData.away_team?.image_path ??
              matchData.away_team_logo
            }
            selectedPlayer={selectedPlayer}
            nearbyPlayers={nearbyPlayers}
            getPlayerPosition={getPlayerPosition}
            onPlayerPress={onPlayerPress}
          />
          <ControlCard
            activeStatType={activeStatType}
            setActiveStatType={setActiveStatType}
            isX90Mode={isX90Mode}
            setIsX90Mode={setIsX90Mode}
            selectedPlayer={selectedPlayer}
            nearbyPlayers={nearbyPlayers}
            getStatValue={getStatValue}
            getOpponentStatValue={getOpponentStatValue}
            statsReady={statsReady}
          />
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
    infoBar: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      borderWidth: 0,
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.xs,
      padding: theme.spacing.md,
    },
    infoText: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
    },
    safeArea: {
      backgroundColor: theme.colors.transparent,
      flex: 1,
    },
    scrollContent: {
      paddingVertical: theme.spacing.md,
    },
  }) as const;
