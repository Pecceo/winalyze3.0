import React, { useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';

import { Image } from '@/shared/components/SafeImage';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { CategoryPicker } from '../components/CategoryPicker';
import { LoadingState } from '../components/LoadingState';
import { MarketList } from '../components/MarketList';
import { MatchList } from '../components/MatchList';
import { OddsList } from '../components/OddsList';
import { SelectionCard } from '../components/SelectionCard';
import { tokens } from '../constants/tokens';
import type { useQuotesFlow, QuotesCardId } from '../hooks/useQuotesFlow';
import type { useQuotesScreenData } from '../hooks/useQuotesScreenData';
import { useQuotesActiveCardScroll } from '../hooks/useQuotesScreenEffects';
import { lq } from '../i18n/register';
import type { Fixture } from '../services/schemas';

type QuotesFlow = ReturnType<typeof useQuotesFlow>;
type QuotesData = ReturnType<typeof useQuotesScreenData>;
type QuotesScreenContentProps = Pick<QuotesFlow, 'actions' | 'cards' | 'state' | 'summaries'> &
  Pick<QuotesData, 'displayedMarkets' | 'marketsQ' | 'matchesQ' | 'oddsQ' | 'rankedOdds'> & {
    isHydrated: boolean;
    seasonEnded: boolean;
  };

const CARD_IDS: QuotesCardId[] = ['match', 'category', 'market'];
const CARD_TEST_IDS: Record<QuotesCardId, string> = {
  category: 'card-category',
  market: 'card-market',
  match: 'card-match',
};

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

function QueryCardContents({
  actions,
  displayedMarkets,
  isHydrated,
  marketsQ,
  matchesQ,
  state,
}: Pick<
  QuotesScreenContentProps,
  'actions' | 'displayedMarkets' | 'isHydrated' | 'marketsQ' | 'matchesQ' | 'state'
>) {
  return {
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
  } as const;
}

export function QuotesScreenContent(props: QuotesScreenContentProps) {
  const leagueScroll = useLeagueTabScroll();
  const { actions, cards, oddsQ, rankedOdds, seasonEnded, state, summaries } = props;
  const scrollRef = useRef<ScrollView>(null);
  const [cardPositions, setCardPositions] = useState<Record<QuotesCardId, number>>({
    category: 0,
    market: 0,
    match: 0,
  });
  useQuotesActiveCardScroll({ activeCard: state.activeCard, cardPositions, scrollRef });
  const visibleCardIds = useMemo(
    () =>
      CARD_IDS.filter(
        (cardId) =>
          cardId === 'match' ||
          (cardId === 'category' ? Boolean(state.match) : Boolean(state.match && state.category)),
      ),
    [state.category, state.match],
  );
  const contentByCard = QueryCardContents(props);

  if (seasonEnded)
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

  return (
    <View style={styles.container} testID="screen.league.quotes">
      <Animated.ScrollView
        {...leagueScroll}
        contentContainerStyle={styles.scrollContent}
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        testID="quotes.scroll"
      >
        <View style={styles.cardStack}>
          {visibleCardIds.map((cardId, index) => {
            const cardState = cards.find((card) => card.id === cardId)!;
            const summary =
              cardId === 'match'
                ? summaries.match
                : cardId === 'category'
                  ? summaries.category
                  : summaries.market;
            return (
              <View
                key={cardId}
                onLayout={(event) => {
                  const y = event.nativeEvent.layout.y;
                  setCardPositions((previous) =>
                    previous[cardId] === y ? previous : { ...previous, [cardId]: y },
                  );
                }}
                style={{ zIndex: cardState.active ? 100 - index : 50 - index }}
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
            onPress={() =>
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
              )
            }
            style={styles.resetText}
          >
            {lq('resetAllCta', 'Tocca qui per azzerare tutte le selezioni')}
          </Text>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  cardStack: {
    gap: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.lg,
  },
  container: { flex: 1 },
  resetBar: {
    borderTopColor: tokens.colors.divider,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: tokens.spacing.lg,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
  },
  resetText: { color: tokens.colors.textMuted, fontSize: 12, textAlign: 'center' },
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
  scrollContent: { paddingBottom: tokens.spacing.lg },
  selectedMatchAway: { flex: 1, justifyContent: 'flex-end' },
  selectedMatchHome: { flex: 1 },
  selectedMatchLogo: { height: 18, width: 18 },
  selectedMatchName: { color: tokens.colors.text, flexShrink: 1, fontSize: 14, fontWeight: '600' },
  selectedMatchRow: { alignItems: 'center', flexDirection: 'row', gap: tokens.spacing.sm },
  selectedMatchTextWrap: { alignItems: 'center', flexDirection: 'row', gap: tokens.spacing.sm },
  selectedMatchWrap: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
