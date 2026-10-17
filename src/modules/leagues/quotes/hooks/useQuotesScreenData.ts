import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getLocale } from '@/core/i18n';

import { localizeAndSortMarkets } from '../constants/marketNames';
import { sortOddsRows } from '../services/adapters';
import {
  getMarketsForFixtureByCategory,
  getOddsForFixtureMarket,
  getUpcomingMatchesForNextRound,
} from '../services/queries';
import { queryKeys } from '../services/queryKeys';
import type { Fixture, Market, OddsRow } from '../services/schemas';

import type { QuotesState } from './useQuotesFlow';
import { useQuotesSelectionSanitizers } from './useQuotesScreenEffects';

type UseQuotesScreenDataOptions = {
  leagueId: string;
  seasonId?: string | number | null | undefined;
  sanitizeSelections: (payload: {
    availableMarketIds?: string[];
    availableMatchIds?: string[];
  }) => void;
  state: Pick<QuotesState, 'category' | 'market' | 'match'>;
  enabled?: boolean;
};

export function useQuotesScreenData({
  leagueId,
  seasonId,
  sanitizeSelections,
  state,
  enabled = true,
}: UseQuotesScreenDataOptions) {
  const matchesQ = useQuery<Fixture[]>({
    enabled,
    queryFn: () => getUpcomingMatchesForNextRound(leagueId, { seasonId }),
    queryKey: queryKeys.matches.byLeague(leagueId, seasonId),
  });

  const fixtureId = state.match?.id ?? '';
  const category = state.category;
  const marketsQ = useQuery<Market[]>({
    enabled: enabled && Boolean(fixtureId && category),
    queryFn: () => getMarketsForFixtureByCategory(fixtureId, category!),
    queryKey:
      fixtureId && category
        ? queryKeys.markets.byFixtureCategory(fixtureId, category)
        : ['noop-markets'],
  });

  const marketId = state.market?.id ?? '';
  const oddsQ = useQuery<OddsRow[]>({
    enabled: enabled && Boolean(fixtureId && marketId),
    queryFn: () => getOddsForFixtureMarket(fixtureId, marketId),
    queryKey:
      fixtureId && marketId ? queryKeys.odds.byFixtureMarket(fixtureId, marketId) : ['noop-odds'],
  });

  useQuotesSelectionSanitizers({
    markets: marketsQ.data,
    marketsFetching: marketsQ.isFetching,
    matches: matchesQ.data,
    matchesFetching: matchesQ.isFetching,
    sanitizeSelections,
  });

  const locale = getLocale();
  const displayedMarkets = useMemo(
    () =>
      localizeAndSortMarkets(
        (marketsQ.data ?? []).map((market) => ({
          ...market,
          developer_name: market.developer_name ?? undefined,
        })),
        locale,
      ),
    [locale, marketsQ.data],
  );
  const rankedOdds = useMemo(() => sortOddsRows(oddsQ.data ?? []), [oddsQ.data]);

  return {
    displayedMarkets,
    marketsQ,
    matchesQ,
    oddsQ,
    rankedOdds,
  } as const;
}
