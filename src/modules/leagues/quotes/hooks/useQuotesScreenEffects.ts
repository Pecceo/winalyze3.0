import { useEffect, type RefObject } from 'react';
import type { ScrollView } from 'react-native';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { SCREEN_SCOPE, SCOPE } from '../constants/scope';
import type { Fixture, Market } from '../services/schemas';
import { buildAnalyticsRefs } from '../utils/analyticsPrivacy';

import type { QuotesCardId, QuotesState } from './useQuotesFlow';

type UseQuotesScreenTelemetryOptions = {
  leagueId: string;
  seasonId?: string | number | null | undefined;
  state: QuotesState;
};

type UseQuotesSelectionSanitizersOptions = {
  markets: Array<Pick<Market, 'id'>> | undefined;
  marketsFetching: boolean;
  matches: Array<Pick<Fixture, 'id'>> | undefined;
  matchesFetching: boolean;
  sanitizeSelections: (payload: {
    availableMarketIds?: string[];
    availableMatchIds?: string[];
  }) => void;
};

type UseQuotesActiveCardScrollOptions = {
  activeCard: QuotesCardId | null;
  cardPositions: Record<QuotesCardId, number>;
  scrollRef: RefObject<ScrollView | null>;
};

export function useQuotesScreenTelemetry({
  leagueId,
  seasonId,
  state,
}: UseQuotesScreenTelemetryOptions) {
  useEffect(() => {
    track(`${SCOPE}.Opened`, {
      ...buildAnalyticsRefs({ leagueId }),
      seasonId: seasonId ?? null,
    });
  }, [leagueId, seasonId]);

  useEffect(() => {
    if (state.match) {
      logger.info?.(`${SCREEN_SCOPE}.match.selected`, { matchId: state.match.id });
    }
  }, [state.match]);

  useEffect(() => {
    if (state.category) {
      logger.info?.(`${SCREEN_SCOPE}.category.selected`, { category: state.category });
    }
  }, [state.category]);

  useEffect(() => {
    if (state.market) {
      logger.info?.(`${SCREEN_SCOPE}.market.selected`, { marketId: state.market.id });
    }
  }, [state.market]);
}

export function useQuotesSelectionSanitizers({
  markets,
  marketsFetching,
  matches,
  matchesFetching,
  sanitizeSelections,
}: UseQuotesSelectionSanitizersOptions) {
  useEffect(() => {
    if (!matches || matchesFetching) {
      return;
    }

    sanitizeSelections({ availableMatchIds: matches.map((match) => match.id) });
  }, [matches, matchesFetching, sanitizeSelections]);

  useEffect(() => {
    if (!markets || marketsFetching) {
      return;
    }

    sanitizeSelections({ availableMarketIds: markets.map((market) => market.id) });
  }, [markets, marketsFetching, sanitizeSelections]);
}

export function useQuotesActiveCardScroll({
  activeCard,
  cardPositions,
  scrollRef,
}: UseQuotesActiveCardScrollOptions) {
  useEffect(() => {
    if (!activeCard) {
      return;
    }

    const y = cardPositions[activeCard] ?? 0;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ animated: true, y: Math.max(0, y - 12) });
    });
  }, [activeCard, cardPositions, scrollRef]);
}
