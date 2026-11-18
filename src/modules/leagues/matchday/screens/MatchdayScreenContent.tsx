// File: src/modules/leagues/matchday/screens/MatchdayScreenContent.tsx
// Descrizione: Presentazione della tab "Giornata".

import React from 'react';
import { RefreshControl, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { t } from '@/src/core/i18n';

import { LoadingState } from '../components/LoadingState';
import { MatchdayMatches } from '../components/MatchdayMatches';
import { RoundGridSheet } from '../components/RoundGridSheet';
import { md } from '../i18n/register';

import { MatchdayToolbar } from './MatchdayToolbar';
import type { useMatchdayScreenModel } from './useMatchdayScreenModel';

type MatchdayScreenModel = ReturnType<typeof useMatchdayScreenModel>;

function MatchdayFixtures({ model }: { model: MatchdayScreenModel }) {
  const {
    currentRound,
    displayedRounds,
    fixtures,
    formatRoundLabel,
    isDomesticCup,
    matchdayQ,
    onNavigate,
    onRefresh,
    recoveryModel,
  } = model;
  const hasRecoveredFixtures = Boolean(
    recoveryModel?.events.some((event) =>
      event.fixtures.some((fixture) => event.fixtureIds.includes(String(fixture.id))),
    ),
  );

  return (
    <QueryState
      isLoading={matchdayQ.isLoading}
      error={matchdayQ.error ?? null}
      isEmpty={fixtures.length === 0 && !hasRecoveredFixtures}
      renderLoading={() => (
        <View testID="screen.league.matchday.loading">
          <LoadingState />
        </View>
      )}
      renderError={(error) => (
        <AppErrorState
          title={t('common.errorTitle', 'Errore')}
          subtitle={__DEV__ ? ((error as Error)?.message ?? '') : ''}
          onRetry={onRefresh}
          retryLabel={t('common.retry', 'Riprova')}
          debugMessage={__DEV__ ? (error as Error)?.message : undefined}
          testID="screen.league.matchday.error"
          retryTestID="matchday.error.retry"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          testID="screen.league.matchday.empty"
          title={
            currentRound
              ? md('emptyForRound', 'Nessuna partita disponibile per la {{round}}', {
                  round: formatRoundLabel(currentRound),
                })
              : displayedRounds.length > 0
                ? md('selectRound', 'Seleziona giornata')
                : md('empty', 'Nessuna partita disponibile per questa giornata')
          }
        />
      )}
    >
      <MatchdayMatches
        matches={fixtures as unknown as import('../components/MatchdayMatches').MatchMini[]}
        groupByDay={!isDomesticCup}
        highlightCompletedFinalWinner={isDomesticCup}
        showDateBeforeTime={isDomesticCup}
        recoveryModel={recoveryModel}
        onNavigate={onNavigate}
      />
    </QueryState>
  );
}

export function MatchdayScreenContent({ model }: { model: MatchdayScreenModel }) {
  const leagueScroll = useLeagueTabScroll();
  const {
    currentRound,
    defaultRound,
    displayedRounds,
    enabled,
    formatRoundLabel,
    isNumericRound,
    roundCellLabel,
    stageKeyForRound,
    stageLabelForRound,
    isDomesticCup,
    nextRound,
    onRefresh,
    onSelectRound,
    prevRound,
    refreshing,
    roundSubtitle,
    setSheetVisible,
    sheetVisible,
    styles,
  } = model;

  if (!enabled) {
    return (
      <AppEmptyState
        title={md('disabled', 'Feature temporaneamente disabilitata')}
        testID="screen.league.matchday.disabled"
      />
    );
  }

  const roundLabel = currentRound
    ? formatRoundLabel(currentRound)
    : isDomesticCup
      ? md('selectRoundCup', 'Seleziona turno')
      : md('selectRound', 'Seleziona giornata');

  return (
    <View style={styles.container} testID="screen.league.matchday">
      <MatchdayToolbar
        {...(nextRound ? { nextRound } : {})}
        onOpenRoundSelector={() => setSheetVisible(true)}
        onSelectRound={onSelectRound}
        {...(prevRound ? { prevRound } : {})}
        roundLabel={roundLabel}
        roundLoading={model.matchdayQ.isLoading}
        roundSubtitle={roundSubtitle}
        sheetVisible={sheetVisible}
        styles={styles.toolbar}
      />
      <RoundGridSheet
        visible={sheetVisible}
        rounds={displayedRounds}
        currentRound={currentRound}
        defaultRound={defaultRound}
        formatRoundLabel={formatRoundLabel}
        stageKeyForRound={stageKeyForRound}
        stageLabelForRound={stageLabelForRound}
        isNumericRound={isNumericRound}
        roundCellLabel={roundCellLabel}
        onSelect={onSelectRound}
        onClose={() => setSheetVisible(false)}
      />
      <Animated.ScrollView
        {...leagueScroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        testID="matchday.scroll"
      >
        <MatchdayFixtures model={model} />
      </Animated.ScrollView>
    </View>
  );
}
