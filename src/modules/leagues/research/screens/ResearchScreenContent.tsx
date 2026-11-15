import React, { useCallback } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { LastMatchActionsModal } from '../components/LastMatchActionsModal';
import { ResearchPlayerMatchStatsModal } from '../components/ResearchPlayerMatchStatsModal';
import { ResearchResultCard } from '../components/ResearchResultCard';
import { ResearchSeasonStatsModal } from '../components/ResearchSeasonStatsModal';
import { lr } from '../i18n/register';
import { pressureScore, pressureTier } from '../utils/pressure';

import { ResearchFiltersHeader } from './ResearchFiltersHeader';
import type { useResearchScreenModel } from './useResearchScreenModel';

type Model = ReturnType<typeof useResearchScreenModel>;

function ResearchEmptyState({ model }: { model: Model }) {
  if (!model.hasSearched) return null;
  if (model.isLoading)
    return (
      <AppEmptyState
        title={lr('loadingTitle', 'Ricerca in corso')}
        testID="screen.league.research.loading"
      />
    );
  if (model.isError)
    return (
      <AppErrorState
        title={lr('errorTitle', 'Errore')}
        subtitle={
          model.searchQuery.error?.message ?? lr('errorSubtitle', 'Si e verificato un errore.')
        }
        onRetry={() => model.searchQuery.refetch()}
        retryLabel={lr('retryLabel', 'Riprova')}
        retryTestID="league.research.error.retry"
        testID="screen.league.research.error"
      />
    );
  return (
    <AppEmptyState
      title={lr('emptyTitle', 'Nessun risultato')}
      subtitle={lr('emptySubtitle', 'Regola i filtri e riprova.')}
      testID="screen.league.research.empty"
    />
  );
}

export function ResearchScreenContent({ model }: { model: Model }) {
  const leagueScroll = useLeagueTabScroll();
  const renderCard = useCallback(
    ({ item }: { item: Model['results'][number] }) => (
      <ResearchResultCard
        result={item}
        eventLabel={model.eventLabel}
        volumeLabel={model.volumeLabel}
        minutesLabel={model.minutesLabel}
        matchesLabel={model.matchesLabel}
        tier={pressureTier(pressureScore(item.delayMatches, item.categoryAverage), model.maxScore)}
        onOpenLastMatch={(player, match) => model.setLastMatchActions({ player, match })}
        onOpenNextMatch={(match) => model.navigateToMatch(match, 'next')}
        onOpenSeasonStats={model.onOpenSeasonStats}
      />
    ),
    [model],
  );
  const header = (
    <ResearchFiltersHeader
      activeFilters={model.activeFilters}
      activeLiveValues={model.activeLiveValues}
      canSearch={model.canSearch}
      categoryId={model.categoryId}
      descriptionText={model.descriptionText}
      hasResults={model.results.length > 0}
      hasSearched={model.hasSearched}
      isError={model.isError}
      isFetching={model.searchQuery.isFetching}
      isLoading={model.isLoading}
      onChangeFilter={model.onChangeFilter}
      onLiveValueChange={model.onLiveValueChange}
      onSearch={model.onSearch}
      onSelectCategory={model.onSelectCategory}
      onSelectPosition={model.onSelectPosition}
      positionId={model.positionId}
      resultsCount={model.results.length}
      setIsDraggingSlider={model.setIsDraggingSlider}
      styles={model.styles}
    />
  );
  return (
    <View style={model.styles.container} testID="screen.league.research">
      <Animated.FlatList
        {...leagueScroll}
        data={model.results}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderCard}
        ListHeaderComponent={header}
        ListEmptyComponent={<ResearchEmptyState model={model} />}
        contentContainerStyle={model.styles.content}
        scrollEnabled={!model.isDraggingSlider}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="league.research.scroll"
      />
      <LastMatchActionsModal
        visible={Boolean(model.lastMatchActions)}
        onClose={() => model.setLastMatchActions(null)}
        onOpenMatch={model.openLastMatchPage}
        onOpenStats={model.openLastMatchStats}
      />
      {model.matchStatsRequest ? (
        <ResearchPlayerMatchStatsModal
          fixtureId={model.matchStatsRequest.match.id}
          playerId={model.matchStatsRequest.player.id}
          playerName={model.matchStatsRequest.player.name}
          playerImage={model.matchStatsRequest.player.photoUrl}
          onClose={() => model.setMatchStatsRequest(null)}
        />
      ) : null}
      {model.seasonStatsPlayer ? (
        <ResearchSeasonStatsModal
          playerId={model.seasonStatsPlayer.id}
          playerName={model.seasonStatsPlayer.name}
          {...(model.playerCompetitionScope
            ? { competitionScope: model.playerCompetitionScope }
            : {})}
          onClose={() => model.setSeasonStatsPlayer(null)}
        />
      ) : null}
    </View>
  );
}
