// File: src/modules/leagues/quotes/screens/QuotesScreen.tsx
// Descrizione: Screen Quotes con flusso 3-card (match, categoria, mercato) e quote reali.

import { useQuery } from '@tanstack/react-query';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { track } from '@/core/analytics';
import { getLocale } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { CategoryPicker } from '../components/CategoryPicker';
import { LoadingState } from '../components/LoadingState';
import { MarketList } from '../components/MarketList';
import { MatchList } from '../components/MatchList';
import { OddsList } from '../components/OddsList';
import { SelectionCard } from '../components/SelectionCard';
import { localizeAndSortMarkets } from '../constants/marketNames';
import { SCREEN_SCOPE, SCOPE } from '../constants/scope';
import { tokens } from '../constants/tokens';
import { useQuotesFlow, type QuotesCardId } from '../hooks/useQuotesFlow';
import { lq, registerQuotesI18n } from '../i18n/register';
import { sortOddsRows } from '../services/adapters';
import {
  getMarketsForFixtureByCategory,
  getOddsForFixtureMarket,
  getUpcomingMatchesForNextRound,
} from '../services/queries';
import { queryKeys } from '../services/queryKeys';
import type { Fixture, Market, OddsRow } from '../services/schemas';
import { buildAnalyticsRefs } from '../utils/analyticsPrivacy';

export type QuotesScreenProps = { leagueId: string };

const CARD_IDS: QuotesCardId[] = ['match', 'category', 'market'];

const styles = StyleSheet.create({
  cardOverlap: {
    marginTop: -10,
  },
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
  home: Fixture['home_team'] | undefined | null;
  away: Fixture['away_team'] | undefined | null;
}) {
  return (
    <View style={styles.selectedMatchWrap}>
      <View style={[styles.selectedMatchRow, styles.selectedMatchHome]}>
        {home?.logo ? (
          <Image
            source={{ uri: home.logo }}
            style={styles.selectedMatchLogo}
            accessibilityLabel={`${home.name ?? 'Home'} logo`}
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
            source={{ uri: away.logo }}
            style={styles.selectedMatchLogo}
            accessibilityLabel={`${away.name ?? 'Away'} logo`}
          />
        ) : null}
      </View>
    </View>
  );
}

function useQuotesScreenLogging(state: ReturnType<typeof useQuotesFlow>['state']) {
  useEffect(() => {
    if (state.match) logger.info?.(`${SCREEN_SCOPE}.match.selected`, { matchId: state.match.id });
  }, [state.match]);

  useEffect(() => {
    if (state.category)
      logger.info?.(`${SCREEN_SCOPE}.category.selected`, { category: state.category });
  }, [state.category]);

  useEffect(() => {
    if (state.market)
      logger.info?.(`${SCREEN_SCOPE}.market.selected`, { marketId: state.market.id });
  }, [state.market]);
}

export function QuotesScreen({ leagueId }: QuotesScreenProps) {
  registerQuotesI18n();

  const { state, actions, cards, summaries, isHydrated } = useQuotesFlow({
    leagueId,
    persistSession: true,
  });

  const scrollRef = useRef<ScrollView>(null);
  const [cardPositions, setCardPositions] = useState<Record<QuotesCardId, number>>({
    match: 0,
    category: 0,
    market: 0,
  });

  useEffect(() => {
    track(`${SCOPE}.Opened`, buildAnalyticsRefs({ leagueId }));
  }, [leagueId]);

  useQuotesScreenLogging(state);

  useEffect(() => {
    if (!state.activeCard) return;
    const y = cardPositions[state.activeCard] ?? 0;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    });
  }, [cardPositions, state.activeCard]);

  const matchesQ = useQuery({
    queryKey: queryKeys.matches.byLeague(leagueId),
    queryFn: () => getUpcomingMatchesForNextRound(leagueId),
  });

  const fixtureId = state.match?.id ?? '';
  const category = state.category;

  const marketsQ = useQuery({
    queryKey:
      fixtureId && category
        ? queryKeys.markets.byFixtureCategory(fixtureId, category)
        : ['noop-markets'],
    queryFn: () => getMarketsForFixtureByCategory(fixtureId, category!),
    enabled: Boolean(fixtureId && category),
  });

  const marketId = state.market?.id ?? '';
  const oddsQ = useQuery({
    queryKey:
      fixtureId && marketId ? queryKeys.odds.byFixtureMarket(fixtureId, marketId) : ['noop-odds'],
    queryFn: () => getOddsForFixtureMarket(fixtureId, marketId),
    enabled: Boolean(fixtureId && marketId),
  });

  useEffect(() => {
    if (!matchesQ.data || matchesQ.isFetching) return;
    const available = matchesQ.data.map((match) => match.id);
    actions.sanitizeSelections({ availableMatchIds: available });
  }, [actions, matchesQ.data, matchesQ.isFetching]);

  useEffect(() => {
    if (!marketsQ.data || marketsQ.isFetching) return;
    const available = marketsQ.data.map((market) => market.id);
    actions.sanitizeSelections({ availableMarketIds: available });
  }, [actions, marketsQ.data, marketsQ.isFetching]);

  const locale = getLocale();
  const displayedMarkets = useMemo(
    () =>
      localizeAndSortMarkets(
        ((marketsQ.data ?? []) as Array<Pick<Market, 'id' | 'name' | 'developer_name'>>).map(
          (market) => ({
            ...market,
            developer_name: market.developer_name ?? undefined,
          }),
        ),
        locale,
      ),
    [locale, marketsQ.data],
  );

  const rankedOdds = useMemo(() => sortOddsRows((oddsQ.data ?? []) as OddsRow[]), [oddsQ.data]);
  const visibleCardIds = useMemo(
    () =>
      CARD_IDS.filter((cardId) => {
        if (cardId === 'match') return true;
        if (cardId === 'category') return Boolean(state.match);
        return Boolean(state.match && state.category);
      }),
    [state.category, state.match],
  );

  const contentByCard: Record<QuotesCardId, React.ReactNode> = {
    match: (
      <QueryState
        isLoading={matchesQ.isLoading || !isHydrated}
        error={matchesQ.isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={!matchesQ.isLoading && (matchesQ.data?.length ?? 0) === 0}
        renderLoading={() => <LoadingState size="large" />}
        renderError={(error) => (
          <AppErrorState
            title={
              typeof error === 'string' ? error : lq('error.generic', 'Si è verificato un errore')
            }
            onRetry={matchesQ.refetch}
            retryLabel={lq('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
          />
        )}
        renderEmpty={() => (
          <AppEmptyState
            title={lq('emptyMatches', 'Nessuna partita disponibile per questo campionato')}
            actionLabel={lq('retry', 'Riprova')}
            onAction={matchesQ.refetch}
          />
        )}
      >
        <MatchList
          matches={(matchesQ.data ?? []) as Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>>}
          onSelect={actions.selectMatch}
        />
      </QueryState>
    ),
    category: <CategoryPicker onPick={actions.selectCategory} />,
    market: (
      <QueryState
        isLoading={marketsQ.isLoading}
        error={marketsQ.isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={
          Boolean(state.match && state.category) &&
          !marketsQ.isLoading &&
          (marketsQ.data?.length ?? 0) === 0
        }
        renderLoading={() => <LoadingState size="small" />}
        renderError={(error) => (
          <AppErrorState
            title={
              typeof error === 'string' ? error : lq('error.generic', 'Si è verificato un errore')
            }
            onRetry={marketsQ.refetch}
            retryLabel={lq('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
          />
        )}
        renderEmpty={() => (
          <AppEmptyState
            title={lq('emptyMarkets', 'Nessun mercato disponibile')}
            subtitle={lq('emptyMarketsSubtitle', 'Cambia partita o categoria e riprova')}
            actionLabel={lq('retry', 'Riprova')}
            onAction={marketsQ.refetch}
          />
        )}
      >
        <MarketList markets={displayedMarkets} onSelect={actions.selectMarket} />
      </QueryState>
    ),
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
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
                  setCardPositions((prev) =>
                    prev[cardId] === y ? prev : { ...prev, [cardId]: y },
                  );
                }}
                style={[index > 0 && styles.cardOverlap, { zIndex }]}
              >
                <SelectionCard
                  title={titleForCard(cardId)}
                  summary={summary}
                  collapsedContent={
                    cardId === 'match' && state.match ? (
                      <SelectedMatchSummary
                        home={state.match.home_team}
                        away={state.match.away_team}
                      />
                    ) : undefined
                  }
                  active={cardState.active}
                  completed={cardState.completed}
                  enabled={cardState.enabled}
                  onPressHeader={() => actions.openCard(cardId)}
                  testID={`card-${cardId}`}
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
              isLoading={oddsQ.isLoading}
              error={oddsQ.isError ? lq('error.generic', 'Si è verificato un errore') : null}
              isEmpty={!oddsQ.isLoading && rankedOdds.length === 0}
              renderLoading={() => <LoadingState size="large" />}
              renderError={(error) => (
                <AppErrorState
                  title={
                    typeof error === 'string'
                      ? error
                      : lq('error.generic', 'Si è verificato un errore')
                  }
                  onRetry={oddsQ.refetch}
                  retryLabel={lq('retry', 'Riprova')}
                  debugMessage={typeof error === 'string' ? error : undefined}
                />
              )}
              renderEmpty={() => (
                <AppEmptyState
                  title={lq('emptyOdds', 'Nessuna quota disponibile')}
                  subtitle={lq('emptyOddsSubtitle', 'Prova un altro mercato')}
                  actionLabel={lq('retry', 'Riprova')}
                  onAction={oddsQ.refetch}
                />
              )}
            >
              <OddsList items={rankedOdds} />
            </QueryState>
          </View>
        ) : null}

        <View style={styles.resetBar}>
          <Text
            accessibilityRole="button"
            accessibilityLabel={lq('resetAllA11y', 'Azzera selezioni quote')}
            style={styles.resetText}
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
                    text: lq('resetConfirm', 'Sì, azzera'),
                    style: 'destructive',
                    onPress: () => actions.resetAll(),
                  },
                ],
              );
            }}
          >
            {lq('resetAllCta', 'Tocca qui per azzerare tutte le selezioni')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
