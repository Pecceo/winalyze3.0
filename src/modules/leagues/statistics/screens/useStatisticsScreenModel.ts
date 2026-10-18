// File: src/modules/leagues/statistics/screens/useStatisticsScreenModel.ts
// Descrizione: Stato, dati derivati e telemetria della schermata statistiche.

import { router } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

import type { LeagueContextValue } from '@/app-lib/league/LeagueContext';
import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';

import { useLeaguePerfOpen } from '../../utils/useLeaguePerfOpen';
import type { LeaderboardItem } from '../components/Leaderboard';
import { getPlayerCategories, useLeagueStatistics } from '../hooks/useLeagueStatistics';
import { getTeamCategories, useLeagueTeamStatistics } from '../hooks/useLeagueTeamStatistics';
import { registerLeagueStatisticsI18n } from '../i18n/register';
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

type ScreenStyles = {
  container: ViewStyle;
  loadingWrap: ViewStyle;
  pad: ViewStyle;
  partialBanner: ViewStyle;
  partialBannerText: TextStyle;
  scroll: ViewStyle;
};

function useScreenStyles(): ScreenStyles {
  const theme = useAppTheme();

  return useMemo(
    () => ({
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
    }),
    [theme],
  );
}

function useStatisticsPerf({
  activeCategoriesCount,
  activeError,
  activeFailedCategoriesCount,
  activeIsEmpty,
  activeStatus,
  data,
  minMatchesBlockedCategoriesCount,
  mode,
}: {
  activeCategoriesCount: number;
  activeError: Error | null;
  activeFailedCategoriesCount: number;
  activeIsEmpty: boolean;
  activeStatus: string;
  data: Record<string, unknown>;
  minMatchesBlockedCategoriesCount: number;
  mode: StatisticsMode;
}) {
  return useMemo(() => {
    const itemsCount = Object.values(data).reduce<number>(
      (count, items) => count + (Array.isArray(items) ? items.length : 0),
      0,
    );
    const status =
      activeStatus === 'full-error' || activeStatus === 'partial-error' || activeError
        ? 'error'
        : activeIsEmpty
          ? 'empty'
          : 'success';

    return {
      metrics: {
        categoriesCount: activeCategoriesCount,
        failedCategoriesCount: activeFailedCategoriesCount,
        itemsCount,
        minMatchesBlockedCategoriesCount,
        mode,
      },
      status,
    } as const;
  }, [
    activeCategoriesCount,
    activeError,
    activeFailedCategoriesCount,
    activeIsEmpty,
    activeStatus,
    data,
    minMatchesBlockedCategoriesCount,
    mode,
  ]);
}

function useStatisticsInteractions({
  leagueId,
  mode,
  playerField,
  retryPlayer,
  retryTeam,
  seasonId,
  setMode,
  setPlayerField,
  setTeamField,
  setTeamLeaderboardExpanded,
  teamField,
}: {
  leagueId: string;
  mode: StatisticsMode;
  playerField: CategoryField;
  retryPlayer: (field: CategoryField) => unknown;
  retryTeam: (field: TeamCategoryField) => unknown;
  seasonId: string | number | null;
  setMode: Dispatch<SetStateAction<StatisticsMode>>;
  setPlayerField: Dispatch<SetStateAction<CategoryField>>;
  setTeamField: Dispatch<SetStateAction<TeamCategoryField>>;
  setTeamLeaderboardExpanded: Dispatch<SetStateAction<boolean>>;
  teamField: TeamCategoryField;
}) {
  const onChangeCategory = useCallback(
    (field: string) => {
      setTeamLeaderboardExpanded(false);
      if (mode === 'teams') setTeamField(field as TeamCategoryField);
      else setPlayerField(field as CategoryField);
      track('Leagues.Statistics.Category.Changed', { leagueId, seasonId, mode, field });
    },
    [leagueId, mode, seasonId, setPlayerField, setTeamField, setTeamLeaderboardExpanded],
  );
  const onChangeMode = useCallback(
    (nextMode: StatisticsMode) => {
      setTeamLeaderboardExpanded(false);
      setMode(nextMode);
    },
    [setMode, setTeamLeaderboardExpanded],
  );
  const onRetryCategory = useCallback(() => {
    if (mode === 'teams') void retryTeam(teamField);
    else void retryPlayer(playerField);
  }, [mode, playerField, retryPlayer, retryTeam, teamField]);

  return { onChangeCategory, onChangeMode, onRetryCategory };
}

export function useStatisticsScreenModel({
  league,
  leagueId,
  seasonId,
}: {
  league: LeagueContextValue | null;
  leagueId: string;
  seasonId: string | number | null;
}) {
  registerLeagueStatisticsI18n();
  const resolvedSeasonId = seasonId ?? league?.leagueData?.season ?? null;
  const normalizedSubType = (league?.leagueData?.subType ?? '').trim().toLowerCase();
  const isDomesticCup = normalizedSubType === 'domestic_cup';
  const [mode, setMode] = useState<StatisticsMode>('teams');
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
  const players = useLeagueStatistics(leagueId, {
    seasonId: resolvedSeasonId,
    enabled: mode === 'players',
    minMatches: LEAGUE_STATISTICS_MIN_MATCHES,
    currentTeamOnly: !isDomesticCup,
  });
  const teams = useLeagueTeamStatistics(leagueId, {
    seasonId: resolvedSeasonId,
    enabled: mode === 'teams',
  });
  const styles = useScreenStyles();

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
  const active = mode === 'teams' ? teams : players;
  const activeCategories = mode === 'teams' ? teamCategories : playerCategories;
  const activeField = mode === 'teams' ? teamField : playerField;
  const activeIsEmpty = Object.values(active.data).every(
    (items) => !Array.isArray(items) || items.length === 0,
  );
  const activeFailed =
    mode === 'teams'
      ? teams.failedCategories.includes(teamField)
      : players.failedCategories.includes(playerField);
  const activeMinBlocked =
    mode === 'players' && players.minMatchesBlockedCategories.includes(playerField);
  const showMinimumMatchesEmptyState =
    mode === 'players' &&
    active.status === 'success' &&
    activeIsEmpty &&
    players.minMatchesBlockedCategories.length > 0;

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
  const { onChangeCategory, onChangeMode, onRetryCategory } = useStatisticsInteractions({
    leagueId,
    mode,
    playerField,
    retryPlayer: players.retryCategory,
    retryTeam: teams.retryCategory,
    seasonId: resolvedSeasonId,
    setMode,
    setPlayerField,
    setTeamField,
    setTeamLeaderboardExpanded,
    teamField,
  });
  const activeFormat =
    mode === 'teams' ? getTeamCategoryFormatter(teamField) : getCategoryFormatter(playerField);

  const statisticsPerf = useStatisticsPerf({
    activeCategoriesCount: activeCategories.length,
    activeError: active.error,
    activeFailedCategoriesCount: active.failedCategories.length,
    activeIsEmpty,
    activeStatus: active.status,
    data: active.data,
    minMatchesBlockedCategoriesCount: players.minMatchesBlockedCategories.length,
    mode,
  });

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Statistics.Perf.Open',
    loading: active.loading,
    metrics: statisticsPerf.metrics,
    scope: 'leagues.statistics',
    status: statisticsPerf.status,
  });

  return {
    activeCategories,
    activeError: active.error,
    activeFailed,
    activeField,
    activeFormat,
    activeIsEmpty,
    activeLoading: active.loading,
    activeMinBlocked,
    activePartialError: active.partialError,
    activeRefresh: active.refresh,
    activeStatus: active.status,
    canShowMoreTeamResults:
      mode === 'teams' && !teamLeaderboardExpanded && teamLeaderboardItems.length > TOP_N,
    leaderboardItems,
    mode,
    onChangeCategory,
    onChangeMode,
    onNavigatePlayer,
    onNavigateTeam,
    onRetryCategory,
    onShowMoreTeamResults: () => setTeamLeaderboardExpanded(true),
    playersMinimumMatchesRequired: players.minimumMatchesRequired,
    showMinimumMatchesEmptyState,
    styles,
  };
}
