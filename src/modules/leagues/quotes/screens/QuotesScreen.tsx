// File: src/modules/leagues/quotes/screens/QuotesScreen.tsx
// Descrizione: Screen Quotes con flusso 3-card (match, categoria, mercato) e quote reali.

import React, { useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Image } from '@/shared/components/SafeImage';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { useLeaguePerfOpen } from '../../utils/useLeaguePerfOpen';
import { CategoryPicker } from '../components/CategoryPicker';
import { LoadingState } from '../components/LoadingState';
import { MarketList } from '../components/MarketList';
import { MatchList } from '../components/MatchList';
import { OddsList } from '../components/OddsList';
import { SelectionCard } from '../components/SelectionCard';
import { tokens } from '../constants/tokens';
import { useQuotesFlow, type QuotesCardId } from '../hooks/useQuotesFlow';
import { useQuotesScreenData } from '../hooks/useQuotesScreenData';
import {
  useQuotesActiveCardScroll,
  useQuotesScreenTelemetry,
} from '../hooks/useQuotesScreenEffects';
import { lq, registerQuotesI18n } from '../i18n/register';
import type { Fixture } from '../services/schemas';

export type QuotesScreenProps = {
  leagueId: string;
  seasonEnded?: boolean;
  seasonId?: string | number | null | undefined;
};

const CARD_IDS: QuotesCardId[] = ['match', 'category', 'market'];
const CARD_TEST_IDS: Record<QuotesCardId, string> = {
  category: 'card-category',
  market: 'card-market',
  match: 'card-match',
};

const styles = StyleSheet.create({
  cardStack: {
    gap: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.lg,
  },
  container: {
    flex: 1,
  },
  resetBar: {
    borderTopColor: tokens.colors.divider,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: tokens.spacing.lg,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
  },
  resetText: {
    color: tokens.colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  resultsTitle: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: tokens.spacing.sm,
  },
  resultsWrap: {
    marginTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.lg,
    paddingHorizontal: tokens.spacing.lg,
  },
  scrollContent: {
    paddingBottom: tokens.spacing.lg,
  },
  selectedMatchAway: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  selectedMatchHome: {
    flex: 1,
  },
  selectedMatchLogo: {
    height: 18,
    width: 18,
  },
  selectedMatchName: {
    color: tokens.colors.text,
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedMatchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  selectedMatchTextWrap: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  selectedMatchWrap: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

function titleForCard(card: QuotesCardId): string {
  if (card === 'match') return lq('card.matchTitle', '1. Seleziona Partita');
  if (card === 'category') return lq('card.categoryTitle', '2. Seleziona Filtro');
  return lq('card.marketTitle', '3. Seleziona Mercato');
}

function SelectedMatchSummary({
  home,
  away,
}: {
  away: Fixture['away_team'] | null | undefined;
  home: Fixture['home_team'] | null | undefined;
}) {
  return (
    <View style={styles.selectedMatchWrap}>
      <View style={[styles.selectedMatchRow, styles.selectedMatchHome]}>
        {home?.logo ? (
          <Image
            accessibilityLabel={`${home.name ?? 'Home'} logo`}
            source={{ uri: home.logo }}
            style={styles.selectedMatchLogo}
          />
        ) : null}
        <Text numberOfLines={1} style={styles.selectedMatchName}>
          {home?.name ?? '—'}
        </Text>
      </View>

      <View style={styles.selectedMatchTextWrap}>
        <Text style={styles.selectedMatchName}>VS</Text>
      </View>

      <View style={[styles.selectedMatchRow, styles.selectedMatchAway]}>
        <Text numberOfLines={1} style={styles.selectedMatchName}>
          {away?.name ?? '—'}
        </Text>
        {away?.logo ? (
          <Image
            accessibilityLabel={`${away.name ?? 'Away'} logo`}
            source={{ uri: away.logo }}
            style={styles.selectedMatchLogo}
          />
        ) : null}
      </View>
    </View>
  );
}

export function QuotesScreen({ leagueId, seasonEnded = false, seasonId }: QuotesScreenProps) {
  registerQuotesI18n();

  const { state, actions, cards, summaries, isHydrated } = useQuotesFlow({
    leagueId,
    seasonId,
    persistSession: true,
  });
  const scrollRef = useRef<ScrollView>(null);
  const [cardPositions, setCardPositions] = useState<Record<QuotesCardId, number>>({
    category: 0,
    market: 0,
    match: 0,
  });
  const { displayedMarkets, marketsQ, matchesQ, oddsQ, rankedOdds } = useQuotesScreenData({
    enabled: !seasonEnded,
    leagueId,
    seasonId,
    sanitizeSelections: actions.sanitizeSelections,
    state,
  });

  useQuotesScreenTelemetry({ leagueId, seasonId, state });
  useQuotesActiveCardScroll({
    activeCard: state.activeCard,
    cardPositions,
    scrollRef,
  });

  const visibleCardIds = useMemo(
    () =>
      CARD_IDS.filter((cardId) => {
        if (cardId === 'match') {
          return true;
        }

        if (cardId === 'category') {
          return Boolean(state.match);
        }

        return Boolean(state.match && state.category);
      }),
    [state.category, state.match],
  );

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
        visibleCardsCount: visibleCardIds.length,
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
    visibleCardIds.length,
  ]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Quotes.Perf.Open',
    loading: matchesQ.isLoading || !isHydrated,
    metrics: quotesPerf.metrics,
    scope: 'leagues.quotes',
    status: quotesPerf.status,
  });

  if (seasonEnded) {
    return (
      <View style={styles.container} testID="screen.league.quotes">
        <AppEmptyState
          subtitle={lq(
            'seasonEndedSubtitle',
            'La stagione è terminata: non possono esserci altre partite.',
          )}
          title={lq('seasonEndedTitle', 'Stagione conclusa')}
          testID="quotes.matches.seasonEnded"
        />
      </View>
    );
  }

  const contentByCard: Record<QuotesCardId, React.ReactNode> = {
    category: <CategoryPicker onPick={actions.selectCategory} />,
    market: (
      <QueryState
        error={marketsQ.isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={
          Boolean(state.match && state.category) &&
          !marketsQ.isLoading &&
          (marketsQ.data?.length ?? 0) === 0
        }
        isLoading={marketsQ.isLoading}
        renderEmpty={() => (
          <AppEmptyState
            actionLabel={lq('retry', 'Riprova')}
            onAction={marketsQ.refetch}
            subtitle={lq('emptyMarketsSubtitle', 'Cambia partita o categoria e riprova')}
            title={lq('emptyMarkets', 'Nessun mercato disponibile')}
            testID="quotes.markets.empty"
          />
        )}
        renderError={(error) => (
          <AppErrorState
            debugMessage={typeof error === 'string' ? error : undefined}
            onRetry={marketsQ.refetch}
            retryLabel={lq('retry', 'Riprova')}
            retryTestID="quotes.markets.error.retry"
            testID="quotes.markets.error"
            title={
              typeof error === 'string' ? error : lq('error.generic', 'Si è verificato un errore')
            }
          />
        )}
        renderLoading={() => (
          <View testID="quotes.markets.loading">
            <LoadingState size="small" />
          </View>
        )}
      >
        <MarketList markets={displayedMarkets} onSelect={actions.selectMarket} />
      </QueryState>
    ),
    match: (
      <QueryState
        error={matchesQ.isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={!matchesQ.isLoading && (matchesQ.data?.length ?? 0) === 0}
        isLoading={matchesQ.isLoading || !isHydrated}
        renderEmpty={() => (
          <AppEmptyState
            actionLabel={lq('retry', 'Riprova')}
            onAction={matchesQ.refetch}
            title={lq('emptyMatches', 'Nessuna partita disponibile per questo campionato')}
            testID="quotes.matches.empty"
          />
        )}
        renderError={(error) => (
          <AppErrorState
            debugMessage={typeof error === 'string' ? error : undefined}
            onRetry={matchesQ.refetch}
            retryLabel={lq('retry', 'Riprova')}
            retryTestID="quotes.matches.error.retry"
            testID="quotes.matches.error"
            title={
              typeof error === 'string' ? error : lq('error.generic', 'Si è verificato un errore')
            }
          />
        )}
        renderLoading={() => (
          <View testID="quotes.matches.loading">
            <LoadingState size="large" />
          </View>
        )}
      >
        <MatchList matches={matchesQ.data ?? []} onSelect={actions.selectMatch} />
      </QueryState>
    ),
  };

  return (
    <View style={styles.container} testID="screen.league.quotes">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        testID="quotes.scroll"
      >
        <View style={styles.cardStack}>
          {visibleCardIds.map((cardId, index) => {
            const cardState = cards.find((card) => card.id === cardId)!;
            const zIndex = cardState.active ? 100 - index : 50 - index;
            let summary: string | null = summaries.market;
            if (cardId === 'match') summary = summaries.match;
            if (cardId === 'category') summary = summaries.category;

            return (
              <View
                key={cardId}
                onLayout={(event) => {
                  const y = event.nativeEvent.layout.y;
                  setCardPositions((previous) =>
                    previous[cardId] === y ? previous : { ...previous, [cardId]: y },
                  );
                }}
                style={{ zIndex }}
              >
                <SelectionCard
                  active={cardState.active}
                  collapsedContent={
                    cardId === 'match' && state.match ? (
                      <SelectedMatchSummary
                        away={state.match.away_team}
                        home={state.match.home_team}
                      />
                    ) : undefined
                  }
                  completed={cardState.completed}
                  enabled={cardState.enabled}
                  onPressHeader={() => actions.openCard(cardId)}
                  summary={summary}
                  testID={CARD_TEST_IDS[cardId]}
                  title={titleForCard(cardId)}
                >
                  {contentByCard[cardId]}
                </SelectionCard>
              </View>
            );
          })}
        </View>

        {state.market ? (
          <View style={styles.resultsWrap}>
            <Text style={styles.resultsTitle}>{lq('oddsListTitle', 'Quote disponibili')}</Text>
            <QueryState
              error={oddsQ.isError ? lq('error.generic', 'Si è verificato un errore') : null}
              isEmpty={!oddsQ.isLoading && rankedOdds.length === 0}
              isLoading={oddsQ.isLoading}
              renderEmpty={() => (
                <AppEmptyState
                  actionLabel={lq('retry', 'Riprova')}
                  onAction={oddsQ.refetch}
                  subtitle={lq('emptyOddsSubtitle', 'Prova un altro mercato')}
                  title={lq('emptyOdds', 'Nessuna quota disponibile')}
                  testID="quotes.odds.empty"
                />
              )}
              renderError={(error) => (
                <AppErrorState
                  debugMessage={typeof error === 'string' ? error : undefined}
                  onRetry={oddsQ.refetch}
                  retryLabel={lq('retry', 'Riprova')}
                  retryTestID="quotes.odds.error.retry"
                  testID="quotes.odds.error"
                  title={
                    typeof error === 'string'
                      ? error
                      : lq('error.generic', 'Si è verificato un errore')
                  }
                />
              )}
              renderLoading={() => (
                <View testID="quotes.odds.loading">
                  <LoadingState size="large" />
                </View>
              )}
            >
              <OddsList items={rankedOdds} marketId={state.market.id} category={state.category} />
            </QueryState>
          </View>
        ) : null}

        <View style={styles.resetBar}>
          <Text
            accessibilityLabel={lq('resetAllA11y', 'Azzera selezioni quote')}
            accessibilityRole="button"
            testID="quotes.resetAll"
            onPress={() => {
              Alert.alert(
                lq('resetAllTitle', 'Azzera tutto?'),
                lq(
                  'resetAllDescription',
                  'Questo cancellerà tutte le selezioni salvate per questa lega.',
                ),
                [
                  { text: lq('cancel', 'Annulla'), style: 'cancel' },
                  {
                    onPress: () => actions.resetAll(),
                    style: 'destructive',
                    text: lq('resetConfirm', 'Sì, azzera'),
                  },
                ],
              );
            }}
            style={styles.resetText}
          >
            {lq('resetAllCta', 'Tocca qui per azzerare tutte le selezioni')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
