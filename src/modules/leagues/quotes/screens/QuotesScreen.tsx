// File: src/modules/leagues/quotes/screens/QuotesScreen.tsx
// Descrizione: Screen Quotes con flusso 3-card (match, categoria, mercato) e quote reali.

import React, { useMemo } from 'react';

import { useLeaguePerfOpen } from '../../utils/useLeaguePerfOpen';
import { useQuotesFlow } from '../hooks/useQuotesFlow';
import { useQuotesScreenData } from '../hooks/useQuotesScreenData';
import { useQuotesScreenTelemetry } from '../hooks/useQuotesScreenEffects';
import { registerQuotesI18n } from '../i18n/register';

import { QuotesScreenContent } from './QuotesScreenContent';

export type QuotesScreenProps = {
  leagueId: string;
  seasonEnded?: boolean;
  seasonId?: string | number | null | undefined;
};

export function QuotesScreen({ leagueId, seasonEnded = false, seasonId }: QuotesScreenProps) {
  registerQuotesI18n();

  const { state, actions, cards, summaries, isHydrated } = useQuotesFlow({
    leagueId,
    seasonId,
    persistSession: true,
  });
  const { displayedMarkets, marketsQ, matchesQ, oddsQ, rankedOdds } = useQuotesScreenData({
    enabled: !seasonEnded,
    leagueId,
    seasonId,
    sanitizeSelections: actions.sanitizeSelections,
    state,
  });

  useQuotesScreenTelemetry({ leagueId, seasonId, state });
  const quotesPerf = useMemo(() => {
    const matchesCount = matchesQ.data?.length ?? 0;
    const status = matchesQ.isError
      ? 'error'
      : matchesCount === 0 && !matchesQ.isLoading
        ? 'empty'
        : 'success';

    return {
      metrics: {
        activeCard: state.activeCard,
        marketsCount: displayedMarkets.length,
        matchesCount,
        oddsCount: rankedOdds.length,
        selectedCategory: Boolean(state.category),
        selectedMarket: Boolean(state.market),
        selectedMatch: Boolean(state.match),
        visibleCardsCount: state.match ? (state.category ? 3 : 2) : 1,
      },
      status,
    } as const;
  }, [
    displayedMarkets.length,
    matchesQ.data?.length,
    matchesQ.isError,
    matchesQ.isLoading,
    rankedOdds.length,
    state.activeCard,
    state.category,
    state.market,
    state.match,
  ]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Quotes.Perf.Open',
    loading: matchesQ.isLoading || !isHydrated,
    metrics: quotesPerf.metrics,
    scope: 'leagues.quotes',
    status: quotesPerf.status,
  });

  return (
    <QuotesScreenContent
      actions={actions}
      cards={cards}
      displayedMarkets={displayedMarkets}
      isHydrated={isHydrated}
      marketsQ={marketsQ}
      matchesQ={matchesQ}
      oddsQ={oddsQ}
      rankedOdds={rankedOdds}
      seasonEnded={seasonEnded}
      state={state}
      summaries={summaries}
    />
  );
}
