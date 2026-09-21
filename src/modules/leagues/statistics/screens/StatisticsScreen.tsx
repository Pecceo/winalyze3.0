// File: src/modules/leagues/statistics/screens/StatisticsScreen.tsx
// Descrizione: Statistiche lega: toggle Squadre/Giocatori, chip categorie e classifica
//   singola (podio top-3 + righe con barre) per la categoria attiva.
// Responsabilità: Orchestrare stato di caricamento/errore/vuoto e comporre i componenti.
// Utilizzo: Invocata dalla route/tab delle leghe.

// Import librerie di base
import { router } from 'expo-router';
import React, { useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

// Import helper/utilità
import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { useLeaguePerfOpen } from '../../utils/useLeaguePerfOpen';
import { CategoryChips } from '../components/CategoryChips';
import { Leaderboard, type LeaderboardItem } from '../components/Leaderboard';
import { LoadingState } from '../components/LoadingState';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { getPlayerCategories, useLeagueStatistics } from '../hooks/useLeagueStatistics';
import { getTeamCategories, useLeagueTeamStatistics } from '../hooks/useLeagueTeamStatistics';
import { registerLeagueStatisticsI18n, ls } from '../i18n/register';
import { LEAGUE_STATISTICS_MIN_MATCHES } from '../services/queries';
import type {
  CategoryField,
  PlayerStat,
  StatisticsMode,
  TeamCategoryField,
  TeamStat,
} from '../services/schemas';
import {
  compactPlayerName,
  getCategoryFormatter,
  getTeamCategoryFormatter,
} from '../utils/formatters';

const TOP_N = 10;
const TEAM_RESULTS_LIMIT = 20;

export function StatisticsScreen({
  leagueId,
  seasonId = null,
}: {
  leagueId: string;
  seasonId?: string | number | null;
}) {
  registerLeagueStatisticsI18n();
  const league = useLeagueContext();
  const resolvedSeasonId = seasonId ?? league?.leagueData?.season ?? null;
  const normalizedSubType = (league?.leagueData?.subType ?? '').trim().toLowerCase();
  const isDomesticCup = normalizedSubType === 'domestic_cup';
  const playerMinMatches = LEAGUE_STATISTICS_MIN_MATCHES;
  const currentTeamOnly = !isDomesticCup;
  const [mode, setMode] = useState<StatisticsMode>('teams');
  const players = useLeagueStatistics(leagueId, {
    seasonId: resolvedSeasonId,
    enabled: mode === 'players',
    minMatches: playerMinMatches,
    currentTeamOnly,
  });
  const teams = useLeagueTeamStatistics(leagueId, {
    seasonId: resolvedSeasonId,
    enabled: mode === 'teams',
  });
  const theme = useAppTheme();
  const playerCategories = getPlayerCategories();
  const teamCategories = getTeamCategories();
  const [playerField, setPlayerField] = useState<CategoryField>(
    playerCategories[0]?.field ?? 'total_goals',
  );
  const [teamField, setTeamField] = useState<TeamCategoryField>(
    teamCategories[0]?.field ?? 'best_attack',
  );
  const [teamLeaderboardExpanded, setTeamLeaderboardExpanded] = useState(false);
  const modeTrackedRef = useRef(false);
  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      loadingWrap: ViewStyle;
      pad: ViewStyle;
      partialBanner: ViewStyle;
      partialBannerText: TextStyle;
      scroll: ViewStyle;
    } = {
      container: { backgroundColor: theme.colors.transparent, flex: 1 },
      loadingWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
      pad: {
        paddingBottom: theme.spacing['6xl'],
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.md,
      },
      partialBanner: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.sm,
      },
      partialBannerText: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      scroll: { flex: 1 },
    };

    return next;
  }, [theme]);

  useEffect(() => {
    track('Leagues.Statistics.Opened', { leagueId, seasonId: resolvedSeasonId, mode: 'teams' });
  }, [leagueId, resolvedSeasonId]);

  useEffect(() => {
    if (!modeTrackedRef.current) {
      modeTrackedRef.current = true;
      return;
    }
    track('Leagues.Statistics.ViewMode.Changed', { leagueId, seasonId: resolvedSeasonId, mode });
  }, [leagueId, mode, resolvedSeasonId]);

  const onNavigatePlayer = useCallback(
    (id: string) => {
      track('Leagues.Statistics.Navigate.Player', {
        id,
        leagueId,
        seasonId: resolvedSeasonId,
        mode: 'players',
      });
      router.push(`/player/${id}`);
    },
    [leagueId, resolvedSeasonId],
  );

  const onNavigateTeam = useCallback(
    (id: string) => {
      track('Leagues.Statistics.Navigate.Team', {
        id,
        leagueId,
        seasonId: resolvedSeasonId,
        mode: 'teams',
      });
      router.push(`/team/${id}`);
    },
    [leagueId, resolvedSeasonId],
  );

  const onChangeCategory = useCallback(
    (field: string) => {
      setTeamLeaderboardExpanded(false);
      if (mode === 'teams') setTeamField(field as TeamCategoryField);
      else setPlayerField(field as CategoryField);
      track('Leagues.Statistics.Category.Changed', {
        leagueId,
        seasonId: resolvedSeasonId,
        mode,
        field,
      });
    },
    [leagueId, mode, resolvedSeasonId],
  );
  const onChangeMode = useCallback((nextMode: StatisticsMode) => {
    setTeamLeaderboardExpanded(false);
    setMode(nextMode);
  }, []);

  const activeLoading = mode === 'teams' ? teams.loading : players.loading;
  const activeStatus = mode === 'teams' ? teams.status : players.status;
  const activeError = mode === 'teams' ? teams.error : players.error;
  const activePartialError = mode === 'teams' ? teams.partialError : players.partialError;
  const activeRefresh = mode === 'teams' ? teams.refresh : players.refresh;
  const activeCategories = mode === 'teams' ? teamCategories : playerCategories;
  const activeField = mode === 'teams' ? teamField : playerField;
  const activeIsEmpty =
    mode === 'teams'
      ? Object.values(teams.data).every((arr) => !Array.isArray(arr) || arr.length === 0)
      : Object.values(players.data).every((arr) => !Array.isArray(arr) || arr.length === 0);
  const showMinimumMatchesEmptyState =
    mode === 'players' &&
    activeStatus === 'success' &&
    activeIsEmpty &&
    players.minMatchesBlockedCategories.length > 0;

  // I ranking Team arrivano già completi fino a 20: l'espansione resta esclusivamente locale.
  const teamLeaderboardItems = useMemo<LeaderboardItem[]>(() => {
    const list = (teams.fullData[teamField] ?? teams.data[teamField] ?? []) as TeamStat[];
    return list.slice(0, TEAM_RESULTS_LIMIT).map((item) => ({
      id: item.id,
      label: item.name,
      subLabel: null,
      imageUri: item.logo,
      value: item.value,
    }));
  }, [teamField, teams.data, teams.fullData]);

  const leaderboardItems = useMemo<LeaderboardItem[]>(() => {
    if (mode === 'teams') {
      return teamLeaderboardItems.slice(0, teamLeaderboardExpanded ? TEAM_RESULTS_LIMIT : TOP_N);
    }
    const list = (players.fullData[playerField] ?? players.data[playerField] ?? []) as PlayerStat[];
    return list.slice(0, TOP_N).map((item) => ({
      id: item.id,
      label: compactPlayerName(item.display_name ?? item.name ?? ''),
      subLabel: item.team_name,
      imageUri: item.photo,
      value: item.value,
    }));
  }, [
    mode,
    playerField,
    players.data,
    players.fullData,
    teamLeaderboardExpanded,
    teamLeaderboardItems,
  ]);
  const canShowMoreTeamResults =
    mode === 'teams' && !teamLeaderboardExpanded && teamLeaderboardItems.length > TOP_N;

  const activeFailed =
    mode === 'teams'
      ? teams.failedCategories.includes(teamField)
      : players.failedCategories.includes(playerField);
  const activeMinBlocked =
    mode === 'players' && players.minMatchesBlockedCategories.includes(playerField);
  const activeFormat =
    mode === 'teams' ? getTeamCategoryFormatter(teamField) : getCategoryFormatter(playerField);
  const onRetryCategory = useCallback(() => {
    if (mode === 'teams') void teams.retryCategory(teamField);
    else void players.retryCategory(playerField);
  }, [mode, playerField, players, teamField, teams]);

  const statisticsPerf = useMemo(() => {
    const activeData = mode === 'teams' ? teams.data : players.data;
    const itemsCount = Object.values(activeData).reduce(
      (count, arr) => count + (Array.isArray(arr) ? arr.length : 0),
      0,
    );
    const failedCategories =
      mode === 'teams' ? teams.failedCategories.length : players.failedCategories.length;
    const status =
      activeStatus === 'full-error' || activeStatus === 'partial-error' || activeError
        ? 'error'
        : activeIsEmpty
          ? 'empty'
          : 'success';

    return {
      metrics: {
        categoriesCount: mode === 'teams' ? teamCategories.length : playerCategories.length,
        failedCategoriesCount: failedCategories,
        itemsCount,
        minMatchesBlockedCategoriesCount: players.minMatchesBlockedCategories.length,
        mode,
      },
      status,
    } as const;
  }, [
    activeError,
    activeIsEmpty,
    activeStatus,
    mode,
    playerCategories.length,
    players.data,
    players.failedCategories.length,
    players.minMatchesBlockedCategories.length,
    teamCategories.length,
    teams.data,
    teams.failedCategories.length,
  ]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Statistics.Perf.Open',
    loading: activeLoading,
    metrics: statisticsPerf.metrics,
    scope: 'leagues.statistics',
    status: statisticsPerf.status,
  });

  return (
    <View style={styles.container} testID="screen.league.statistics">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.pad}
        testID="league.statistics.scroll"
      >
        <ViewModeToggle mode={mode} onChange={onChangeMode} />
        <QueryState
          isLoading={activeLoading}
          error={activeStatus === 'full-error' ? activeError : null}
          isEmpty={activeStatus === 'success' && activeIsEmpty}
          renderLoading={() => (
            <View style={styles.loadingWrap} testID="screen.league.statistics.loading">
              <LoadingState label={ls('loading', 'Caricamento statistiche...')} />
            </View>
          )}
          renderError={() => (
            <View style={styles.loadingWrap} testID="screen.league.statistics.error">
              <AppErrorState
                title={t('common.errorTitle', 'Errore')}
                subtitle={activeError?.message ?? ls('error', 'Si è verificato un errore')}
                onRetry={() => void activeRefresh()}
                retryLabel={t('common.retry', 'Riprova')}
                retryTestID="league.statistics.error.retry"
              />
            </View>
          )}
          renderEmpty={() => (
            <View style={styles.loadingWrap} testID="screen.league.statistics.empty">
              <AppEmptyState
                title={
                  showMinimumMatchesEmptyState
                    ? ls('minimumMatchesTitle', 'Statistiche in arrivo')
                    : ls('empty', 'Nessun dato disponibile')
                }
                subtitle={
                  showMinimumMatchesEmptyState
                    ? ls(
                        'minimumMatchesSubtitle',
                        'Le classifiche per media vengono mostrate solo dopo almeno {{count}} presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
                        { count: players.minimumMatchesRequired },
                      )
                    : undefined
                }
              />
            </View>
          )}
        >
          {activeStatus === 'partial-error' && activePartialError ? (
            <View style={styles.partialBanner} testID="league.statistics.partialError">
              <Text style={styles.partialBannerText}>{activePartialError.message}</Text>
            </View>
          ) : null}
          <CategoryChips
            categories={activeCategories}
            active={activeField}
            onChange={onChangeCategory}
          />
          <Leaderboard
            items={leaderboardItems}
            format={activeFormat}
            onItemPress={mode === 'teams' ? onNavigateTeam : onNavigatePlayer}
            failed={activeFailed}
            onRetry={onRetryCategory}
            emptyTitle={
              activeMinBlocked ? ls('minimumMatchesTitle', 'Statistiche in arrivo') : undefined
            }
            emptySubtitle={
              activeMinBlocked
                ? ls(
                    'minimumMatchesSubtitle',
                    'Le classifiche per media vengono mostrate solo dopo almeno {{count}} presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
                    { count: players.minimumMatchesRequired },
                  )
                : undefined
            }
            insufficientSample={activeMinBlocked}
            onShowMore={canShowMoreTeamResults ? () => setTeamLeaderboardExpanded(true) : undefined}
            showMoreLabel={ls('more', 'Mostra Altro')}
            showMoreAccessibilityLabel={ls('topList', 'Elenco Top 20')}
            testID={`league.statistics.leaderboard.${mode}.${activeField}`}
          />
        </QueryState>
      </ScrollView>
    </View>
  );
}
