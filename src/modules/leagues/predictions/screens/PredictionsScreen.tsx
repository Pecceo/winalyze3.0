// File: src/modules/leagues/predictions/screens/PredictionsScreen.tsx
// Description: Main screen for leagues/predictions tab.

import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Minus, Plus } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { t } from '@/core/i18n';
import { useAppTheme, Text as AppText } from '@/core/theme';
import {
  MATCHDAY_DROPDOWN_MAX_HEIGHT,
  MATCHDAY_DROPDOWN_TOP,
  MATCHDAY_DROPDOWN_WIDTH,
} from '@/modules/leagues/matchday/constants/layout';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { isFinalStatus } from '@/shared/utils/matchStatus';

import { LoadingState } from '../components/LoadingState';
import { ModelScoreboard } from '../components/ModelScoreboard';
import { PredictionMatchCardContainer } from '../components/PredictionMatchCardContainer';
import { useLeaguePredictions } from '../hooks/useLeaguePredictions';
import { useModelScore } from '../hooks/useModelScore';
import { lp, registerPredictionsI18n } from '../i18n/register';
import { getFixturePredictionCards } from '../services/queries';
import { predictionsQueryKeys } from '../services/queryKeys';
import type { PredictionFixture } from '../types';

export interface PredictionsScreenProps {
  leagueId: string;
  seasonId?: string | number | null;
}

function formatRoundLabel(round: string): string {
  const trimmed = round.trim();
  if (!trimmed) return '';
  return /^\d+$/.test(trimmed)
    ? lp('header.round', 'Giornata {{round}}', { round: trimmed })
    : trimmed;
}

export function PredictionsScreen({ leagueId, seasonId }: PredictionsScreenProps) {
  registerPredictionsI18n();
  const theme = useAppTheme();
  const queryClient = useQueryClient();
  const q = useLeaguePredictions(leagueId, seasonId);
  const modelScore = useModelScore(Number(leagueId));
  const iconSize = Math.round(theme.fontSizes.lg);

  const [showDropdown, setShowDropdown] = useState(false);
  const [expandedByFixture, setExpandedByFixture] = useState<Record<number, boolean>>({});

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      content: ViewStyle;
      dropdown: ViewStyle;
      dropdownBackdrop: ViewStyle;
      dropdownItem: ViewStyle;
      dropdownItemText: TextStyle;
      dropdownItemTextSelected: TextStyle;
      dropdownOverlay: ViewStyle;
      dropdownScroll: ViewStyle;
      header: ViewStyle;
      roundButton: ViewStyle;
      roundLabelRow: ViewStyle;
      roundLabelText: TextStyle;
      stateContainer: ViewStyle;
      tabButton: ViewStyle;
      tabButtonDisabled: ViewStyle;
      tabLabel: TextStyle;
      tabLabelActive: TextStyle;
      toolbar: ViewStyle;
    } = {
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
      },
      content: {
        paddingBottom: theme.spacing['8xl'],
      },
      dropdown: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        borderWidth: StyleSheet.hairlineWidth,
        elevation: 4,
        left: theme.spacing.lg,
        maxHeight: MATCHDAY_DROPDOWN_MAX_HEIGHT,
        position: 'absolute',
        top: MATCHDAY_DROPDOWN_TOP,
        width: MATCHDAY_DROPDOWN_WIDTH,
        zIndex: 2,
      },
      dropdownBackdrop: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 1,
      },
      dropdownItem: {
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      dropdownItemText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      dropdownItemTextSelected: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      dropdownOverlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 20,
      },
      dropdownScroll: {
        maxHeight: MATCHDAY_DROPDOWN_MAX_HEIGHT,
      },
      header: {
        marginBottom: theme.spacing.sm,
        marginTop: theme.spacing.md,
      },
      roundButton: {
        flex: 2,
        minWidth: MATCHDAY_DROPDOWN_WIDTH,
      },
      roundLabelRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'center',
      },
      roundLabelText: {
        flexShrink: 1,
        textAlign: 'center',
      },
      stateContainer: {
        minHeight: 320,
      },
      tabButton: {
        alignItems: 'center',
        flex: 1,
        paddingBottom: theme.spacing.xs,
        paddingTop: theme.spacing.sm,
      },
      tabButtonDisabled: {
        opacity: 0.6,
      },
      tabLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
      },
      tabLabelActive: {
        color: theme.colors.textPrimary,
      },
      toolbar: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.lg,
        justifyContent: 'center',
        marginBottom: theme.spacing.md,
      },
    };

    return next;
  }, [theme]);

  const headerSubtitle = useMemo(() => {
    if (!q.round) return lp('header.subtitle', 'Prossima giornata disponibile');
    const round = formatRoundLabel(q.round);
    if (!round) return lp('header.subtitle', 'Prossima giornata disponibile');
    return round;
  }, [q.round]);

  const keyExtractor = useCallback((fixture: PredictionFixture) => String(fixture.id), []);
  const displayedRounds = useMemo(() => {
    if (!q.round) return q.rounds;
    const hasSelected = q.rounds.includes(q.round);
    if (!hasSelected) return q.rounds;
    return [q.round, ...q.rounds.filter((round) => round !== q.round)];
  }, [q.round, q.rounds]);
  const roundLabel = q.round ? formatRoundLabel(q.round) : lp('round.select', 'Seleziona giornata');

  const completedFixtures = useMemo(
    () => q.fixtures.filter((fixture) => isFinalStatus(fixture.status)),
    [q.fixtures],
  );
  const predictionsPerf = useMemo(() => {
    const expandedFixturesCount = Object.values(expandedByFixture).filter(Boolean).length;
    const status = !q.enabled
      ? 'disabled'
      : q.error
        ? 'error'
        : q.fixtures.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        completedFixturesCount: completedFixtures.length,
        expandedFixturesCount,
        fixturesCount: q.fixtures.length,
        roundsCount: q.rounds.length,
      },
      status,
    } as const;
  }, [
    completedFixtures.length,
    expandedByFixture,
    q.enabled,
    q.error,
    q.fixtures.length,
    q.rounds.length,
  ]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Predictions.Perf.Open',
    loading: q.enabled ? q.isLoading : false,
    metrics: predictionsPerf.metrics,
    scope: 'leagues.predictions',
    status: predictionsPerf.status,
  });

  useEffect(() => {
    if (!q.enabled) return;
    if (!completedFixtures.length) return;

    let cancelled = false;
    const BATCH_SIZE = 4;
    const MAX_PREFETCH = 40;
    const fixturesToPrefetch = completedFixtures.slice(0, MAX_PREFETCH);

    const run = async () => {
      for (let index = 0; index < fixturesToPrefetch.length; index += BATCH_SIZE) {
        if (cancelled) return;
        const batch = fixturesToPrefetch.slice(index, index + BATCH_SIZE);
        await Promise.all(
          batch.map(async (fixture) => {
            const key = predictionsQueryKeys.fixtureCards(
              fixture.leagueId,
              fixture.id,
              fixture.status,
            );
            if (queryClient.getQueryData(key)) return;
            await queryClient.prefetchQuery({
              queryKey: key,
              staleTime: 60 * 60 * 1000,
              gcTime: 24 * 60 * 60 * 1000,
              queryFn: async () =>
                getFixturePredictionCards({
                  fixtureId: fixture.id,
                  leagueId: fixture.leagueId,
                  homeTeam: fixture.homeTeam,
                  awayTeam: fixture.awayTeam,
                  referee: fixture.referee,
                }),
            });
          }),
        );
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [completedFixtures, q.enabled, queryClient]);

  const renderFixture = useCallback(
    ({ item: fixture }: { item: PredictionFixture }) => {
      const expanded = Boolean(expandedByFixture[fixture.id]);
      return (
        <PredictionMatchCardContainer
          fixture={fixture}
          expanded={expanded}
          onToggle={() =>
            setExpandedByFixture((previous) => ({
              ...previous,
              [fixture.id]: !previous[fixture.id],
            }))
          }
        />
      );
    },
    [expandedByFixture],
  );

  if (!q.enabled) {
    return (
      <AppEmptyState
        title={lp('states.disabled', 'Feature temporaneamente disabilitata')}
        testID="screen.league.predictions.disabled"
      />
    );
  }

  return (
    <View style={styles.container} testID="screen.league.predictions">
      <View style={styles.header}>
        <AppText variant="sectionTitle">
          {lp('header.title', 'Pronostici prossima giornata')}
        </AppText>
        <AppText variant="caption">{headerSubtitle}</AppText>
      </View>
      <View style={styles.toolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={lp('round.prev', 'Seleziona giornata precedente')}
          accessibilityState={{ disabled: !q.prevRound }}
          testID="predictions.prevRoundButton"
          disabled={!q.prevRound}
          onPress={() => {
            if (!q.prevRound) return;
            q.setRound(q.prevRound);
            setShowDropdown(false);
          }}
          style={[styles.tabButton, !q.prevRound ? styles.tabButtonDisabled : null]}
        >
          <Minus
            size={iconSize}
            color={q.prevRound ? theme.colors.textPrimary : theme.colors.textMuted}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setShowDropdown((value) => !value)}
          accessibilityLabel={lp('round.select', 'Seleziona giornata')}
          accessibilityHint={lp('round.hint', 'Apri il menu a tendina per scegliere la giornata')}
          accessibilityState={{ expanded: showDropdown }}
          testID="predictions.roundSelector"
          style={[styles.tabButton, styles.roundButton]}
        >
          <View style={styles.roundLabelRow}>
            <AppText
              style={[styles.tabLabel, styles.tabLabelActive, styles.roundLabelText]}
              numberOfLines={1}
            >
              {roundLabel}
            </AppText>
            <ChevronDown size={iconSize} color={theme.colors.textPrimary} />
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={lp('round.next', 'Seleziona giornata successiva')}
          accessibilityState={{ disabled: !q.nextRound }}
          testID="predictions.nextRoundButton"
          disabled={!q.nextRound}
          onPress={() => {
            if (!q.nextRound) return;
            q.setRound(q.nextRound);
            setShowDropdown(false);
          }}
          style={[styles.tabButton, !q.nextRound ? styles.tabButtonDisabled : null]}
        >
          <Plus
            size={iconSize}
            color={q.nextRound ? theme.colors.textPrimary : theme.colors.textMuted}
          />
        </Pressable>
      </View>

      {showDropdown && q.rounds.length > 0 ? (
        <View style={styles.dropdownOverlay} pointerEvents="box-none">
          <Pressable
            style={styles.dropdownBackdrop}
            pointerEvents="box-only"
            accessibilityRole="button"
            accessibilityLabel={t('common.close', 'Chiudi')}
            testID="predictions.roundOverlay"
            onPress={() => setShowDropdown(false)}
          />
          <View style={styles.dropdown} pointerEvents="auto">
            <ScrollView
              style={styles.dropdownScroll}
              testID="predictions.roundDropdown"
              accessibilityRole="menu"
              accessibilityLabel={lp('round.menu', 'Menu delle giornate')}
            >
              {displayedRounds.map((round) => (
                <TouchableRipple
                  key={round}
                  style={styles.dropdownItem}
                  onPress={() => {
                    q.setRound(round);
                    setShowDropdown(false);
                  }}
                  accessibilityRole="menuitem"
                  accessibilityLabel={lp('round.selectItem', 'Seleziona {{round}}', { round })}
                  accessibilityState={{ selected: q.round === round }}
                  testID={`predictions.roundOption.${round}`}
                >
                  <AppText
                    style={
                      q.round === round ? styles.dropdownItemTextSelected : styles.dropdownItemText
                    }
                  >
                    {formatRoundLabel(round)}
                  </AppText>
                </TouchableRipple>
              ))}
            </ScrollView>
          </View>
        </View>
      ) : null}

      {modelScore.settled > 0 ? <ModelScoreboard score={modelScore} /> : null}

      <QueryState
        isLoading={q.isLoading}
        error={q.error}
        isEmpty={q.fixtures.length === 0}
        renderLoading={() => (
          <View testID="screen.league.predictions.loading">
            <LoadingState />
          </View>
        )}
        renderError={(error) => (
          <View style={styles.stateContainer} testID="screen.league.predictions.error">
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={lp(
                'states.errorMatches',
                'Impossibile caricare le partite della giornata selezionata',
              )}
              retryLabel={t('common.retry', 'Riprova')}
              onRetry={() => {
                void q.refetch();
              }}
              debugMessage={__DEV__ ? (error as Error)?.message : undefined}
              retryTestID="predictions.error.retry"
            />
          </View>
        )}
        renderEmpty={() => (
          <View style={styles.stateContainer} testID="screen.league.predictions.empty">
            <AppEmptyState
              title={lp(
                'states.emptyMatches',
                'Nessuna partita disponibile per la giornata selezionata',
              )}
            />
          </View>
        )}
      >
        <FlatList
          data={q.fixtures}
          keyExtractor={keyExtractor}
          renderItem={renderFixture}
          contentContainerStyle={styles.content}
          refreshing={q.isFetching && !q.isLoading}
          onRefresh={() => {
            void q.refetch();
          }}
          removeClippedSubviews={false}
          testID="predictions.fixtureList"
        />
      </QueryState>
    </View>
  );
}
