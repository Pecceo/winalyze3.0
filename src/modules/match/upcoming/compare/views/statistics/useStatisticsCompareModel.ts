import { useEffect, useMemo, useState } from 'react';

import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import {
  STAT_MARKET_META,
  type StatMarketId,
} from '@/modules/match/upcoming/compare/constants/statMarketMeta';
import { usePreMatchCompare } from '@/modules/match/upcoming/compare/hooks/usePreMatchCompare';
import type { StatMarketsData } from '@/modules/match/upcoming/compare/services/getStatMarketsData';
import {
  useCompareStatMarketsQuery,
  useCompareStatsQuery,
} from '@/modules/match/upcoming/compare/services/queries';
import type { FilterMode } from '@/modules/match/upcoming/compare/types/filters';
import type { TeamStats } from '@/modules/match/upcoming/compare/types/teamStats';
import { expected } from '@/modules/match/upcoming/compare/utils/expected';
import { toFixed1 } from '@/modules/match/upcoming/compare/utils/format';
import {
  compareToLeague,
  overUnderForTotal,
  venueExpected,
} from '@/modules/match/upcoming/compare/utils/statMarkets';
import {
  COMPARE_BALL_POSSESSION_ICON,
  COMPARE_CORNERS_ICON,
  COMPARE_FOULS_ICON,
  COMPARE_OFFSIDES_ICON,
  COMPARE_RED_CARDS_ICON,
  COMPARE_SAVES_ICON,
  COMPARE_SHOTS_ON_TARGET_ICON,
  COMPARE_TACKLES_ICON,
  COMPARE_TOTAL_SHOTS_ICON,
  COMPARE_YELLOW_CARDS_ICON,
} from '@/shared/assets/images';

import type { CompareCategory, StatisticsCompareViewProps } from './types';

const FILTER_MODE_FIXED: FilterMode = 'tutte';

const CATEGORY_IMAGES: Record<StatMarketId, number> = {
  shotsTotal: COMPARE_TOTAL_SHOTS_ICON,
  shotsOnTarget: COMPARE_SHOTS_ON_TARGET_ICON,
  fouls: COMPARE_FOULS_ICON,
  tackles: COMPARE_TACKLES_ICON,
  offsides: COMPARE_OFFSIDES_ICON,
  corners: COMPARE_CORNERS_ICON,
  yellowCards: COMPARE_YELLOW_CARDS_ICON,
  redCards: COMPARE_RED_CARDS_ICON,
  saves: COMPARE_SAVES_ICON,
  possession: COMPARE_BALL_POSSESSION_ICON,
};

const hasCategoryImage = (id: string): id is StatMarketId =>
  Object.prototype.hasOwnProperty.call(CATEGORY_IMAGES, id);

const readStat = (stats: TeamStats | null, field: string): number | null => {
  if (!stats) return null;
  const value = (stats as unknown as Record<string, unknown>)[field];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const usableVenue = (stats: TeamStats | null | undefined): TeamStats | null =>
  stats && typeof stats.matches_played === 'number' && stats.matches_played > 0 ? stats : null;

const formatDefault = (value: number) => toFixed1(value);
const formatPercent = (value: number) => `${toFixed1(value)}%`;

export function useStatisticsCompareModel(props: StatisticsCompareViewProps) {
  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    enabled: true,
  });
  const { loading, errorMessage, statCards, possessionCard, isEmpty } = usePreMatchCompare({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    setFilterMode: () => {},
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    isFetching: statsQuery.isFetching,
    error: statsQuery.error ?? null,
    enabled: true,
  });
  const statMarketsQuery = useCompareStatMarketsQuery({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    enabled: true,
  });
  const statMarkets: StatMarketsData | null = statMarketsQuery.data ?? null;
  const homeVenue = usableVenue(statMarkets?.homeVenueStats);
  const awayVenue = usableVenue(statMarkets?.awayVenueStats);
  const leagueAverages = useMemo(
    () => statMarkets?.leagueAverages ?? {},
    [statMarkets?.leagueAverages],
  );
  const categories = useMemo<CompareCategory[]>(() => {
    const base: CompareCategory[] = [];
    if (possessionCard) {
      const homeFor = possessionCard.homeValue;
      const awayFor = possessionCard.awayValue;
      const homeAgainst =
        typeof homeFor === 'number' && Number.isFinite(homeFor) ? Math.max(0, 100 - homeFor) : null;
      const awayAgainst =
        typeof awayFor === 'number' && Number.isFinite(awayFor) ? Math.max(0, 100 - awayFor) : null;
      const homeExpected = expected(homeFor, awayAgainst);
      const awayExpected = expected(awayFor, homeAgainst);
      const matchExpected =
        homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;
      base.push({
        id: 'possession',
        title: possessionCard.title,
        image: CATEGORY_IMAGES.possession,
        expected:
          homeExpected === null || awayExpected === null || matchExpected === null
            ? null
            : {
                home: homeExpected,
                away: awayExpected,
                match: matchExpected,
                formatValue: formatPercent,
              },
      });
    }
    base.push(
      ...statCards
        .map<CompareCategory | null>((card) => {
          if (!hasCategoryImage(card.id)) return null;
          const meta = STAT_MARKET_META[card.id];
          const forField = meta.base ? `${meta.base}_for` : null;
          const againstField = meta.base ? `${meta.base}_against` : null;
          const homeExpected = venueExpected({
            teamVenueFor: forField ? readStat(homeVenue, forField) : null,
            oppVenueAgainst: againstField ? readStat(awayVenue, againstField) : null,
            teamVenueAvailable: Boolean(homeVenue),
            oppVenueAvailable: Boolean(awayVenue),
            teamGeneralFor: card.homeFor,
            oppGeneralAgainst: card.awayAgainst,
          });
          const awayExpected = venueExpected({
            teamVenueFor: forField ? readStat(awayVenue, forField) : null,
            oppVenueAgainst: againstField ? readStat(homeVenue, againstField) : null,
            teamVenueAvailable: Boolean(awayVenue),
            oppVenueAvailable: Boolean(homeVenue),
            teamGeneralFor: card.awayFor,
            oppGeneralAgainst: card.homeAgainst,
          });
          const matchExpected =
            homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;
          return {
            id: card.id,
            title: card.title,
            image: CATEGORY_IMAGES[card.id],
            expected:
              homeExpected === null || awayExpected === null || matchExpected === null
                ? null
                : {
                    home: homeExpected,
                    away: awayExpected,
                    match: matchExpected,
                    formatValue: formatDefault,
                  },
            ou: meta.count && matchExpected !== null ? overUnderForTotal(matchExpected) : null,
            league:
              meta.leagueKey && matchExpected !== null
                ? compareToLeague(matchExpected, leagueAverages[meta.leagueKey]?.matchTotal ?? null)
                : null,
          };
        })
        .filter((card): card is CompareCategory => card !== null),
    );
    return base;
  }, [awayVenue, homeVenue, leagueAverages, possessionCard, statCards]);
  const hasAvailableExpected = categories.some((category) => category.expected !== null);
  const perfMetrics = useMemo(
    () => ({
      awayMatchesPlayed: statsQuery.data?.awayStats?.matches_played ?? null,
      categoriesCount: categories.length,
      hasPossession: Boolean(possessionCard),
      homeMatchesPlayed: statsQuery.data?.homeStats?.matches_played ?? null,
      marketFamily: 'statistics',
      statCardsCount: statCards.length,
    }),
    [
      categories.length,
      possessionCard,
      statCards.length,
      statsQuery.data?.awayStats?.matches_played,
      statsQuery.data?.homeStats?.matches_played,
    ],
  );
  const perfStatus: MatchPerfStatus = statsQuery.error
    ? 'error'
    : isEmpty || !hasAvailableExpected
      ? 'empty'
      : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Compare.Perf.Open',
    loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeamId}:${props.awayTeamId}:${props.leagueId}:${props.seasonId ?? 'season:unknown'}:statistics`,
    scope: 'match.upcoming.compare',
    status: perfStatus,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const resolvedSelectedIndex = selectedIndex < categories.length ? selectedIndex : 0;
  useEffect(() => {
    if (selectedIndex !== resolvedSelectedIndex) setSelectedIndex(resolvedSelectedIndex);
  }, [resolvedSelectedIndex, selectedIndex]);

  return {
    categories,
    error: statsQuery.error ?? null,
    errorMessage,
    hasAvailableExpected,
    isEmpty,
    loading,
    refetch: statsQuery.refetch,
    resolvedSelectedIndex,
    selectedCategory: categories[resolvedSelectedIndex],
    selectedIndex,
    setSelectedIndex,
  };
}
