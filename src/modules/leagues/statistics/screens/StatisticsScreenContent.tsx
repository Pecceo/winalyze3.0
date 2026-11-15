// File: src/modules/leagues/statistics/screens/StatisticsScreenContent.tsx
// Descrizione: Presentazione della schermata statistiche, separata dalla composizione del modello.

import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { t } from '@/core/i18n';
import { Text } from '@/core/theme';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { CategoryChips } from '../components/CategoryChips';
import { Leaderboard } from '../components/Leaderboard';
import { LoadingState } from '../components/LoadingState';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { ls } from '../i18n/register';

import type { useStatisticsScreenModel } from './useStatisticsScreenModel';

type StatisticsScreenModel = ReturnType<typeof useStatisticsScreenModel>;

export function StatisticsScreenContent({ model }: { model: StatisticsScreenModel }) {
  const leagueScroll = useLeagueTabScroll();
  const {
    activeCategories,
    activeError,
    activeFailed,
    activeField,
    activeFormat,
    activeIsEmpty,
    activeLoading,
    activeMinBlocked,
    activePartialError,
    activeRefresh,
    activeStatus,
    canShowMoreTeamResults,
    leaderboardItems,
    mode,
    onChangeCategory,
    onChangeMode,
    onNavigatePlayer,
    onNavigateTeam,
    onRetryCategory,
    onShowMoreTeamResults,
    playersMinimumMatchesRequired,
    showMinimumMatchesEmptyState,
    styles,
  } = model;

  return (
    <View style={styles.container} testID="screen.league.statistics">
      <Animated.ScrollView
        {...leagueScroll}
        style={styles.scroll}
        contentContainerStyle={styles.pad}
        testID="league.statistics.scroll"
      >
        <ViewModeToggle mode={mode} onChange={onChangeMode} />
        <QueryState
          isLoading={activeLoading}
          error={activeStatus === 'full-error' ? activeError : null}
          isEmpty={activeStatus === 'success' && activeIsEmpty}
          renderLoading={() => (
            <View style={styles.loadingWrap} testID="screen.league.statistics.loading">
              <LoadingState label={ls('loading', 'Caricamento statistiche...')} />
            </View>
          )}
          renderError={() => (
            <View style={styles.loadingWrap} testID="screen.league.statistics.error">
              <AppErrorState
                title={t('common.errorTitle', 'Errore')}
                subtitle={activeError?.message ?? ls('error', 'Si è verificato un errore')}
                onRetry={() => void activeRefresh()}
                retryLabel={t('common.retry', 'Riprova')}
                retryTestID="league.statistics.error.retry"
              />
            </View>
          )}
          renderEmpty={() => (
            <View style={styles.loadingWrap} testID="screen.league.statistics.empty">
              <AppEmptyState
                title={
                  showMinimumMatchesEmptyState
                    ? ls('minimumMatchesTitle', 'Statistiche in arrivo')
                    : ls('empty', 'Nessun dato disponibile')
                }
                subtitle={
                  showMinimumMatchesEmptyState
                    ? ls(
                        'minimumMatchesSubtitle',
                        'Le classifiche per media vengono mostrate solo dopo almeno {{count}} presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
                        { count: playersMinimumMatchesRequired },
                      )
                    : undefined
                }
              />
            </View>
          )}
        >
          {activeStatus === 'partial-error' && activePartialError ? (
            <View style={styles.partialBanner} testID="league.statistics.partialError">
              <Text style={styles.partialBannerText}>{activePartialError.message}</Text>
            </View>
          ) : null}
          <CategoryChips
            categories={activeCategories}
            active={activeField}
            onChange={onChangeCategory}
          />
          <Leaderboard
            items={leaderboardItems}
            format={activeFormat}
            onItemPress={mode === 'teams' ? onNavigateTeam : onNavigatePlayer}
            failed={activeFailed}
            onRetry={onRetryCategory}
            emptyTitle={
              activeMinBlocked ? ls('minimumMatchesTitle', 'Statistiche in arrivo') : undefined
            }
            emptySubtitle={
              activeMinBlocked
                ? ls(
                    'minimumMatchesSubtitle',
                    'Le classifiche per media vengono mostrate solo dopo almeno {{count}} presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
                    { count: playersMinimumMatchesRequired },
                  )
                : undefined
            }
            insufficientSample={activeMinBlocked}
            onShowMore={canShowMoreTeamResults ? onShowMoreTeamResults : undefined}
            showMoreLabel={ls('more', 'Mostra Altro')}
            showMoreAccessibilityLabel={ls('topList', 'Elenco Top 20')}
            testID={`league.statistics.leaderboard.${mode}.${activeField}`}
          />
        </QueryState>
      </Animated.ScrollView>
    </View>
  );
}
