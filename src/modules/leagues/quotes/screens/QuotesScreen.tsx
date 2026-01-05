// File: src/modules/leagues/quotes/screens/QuotesScreen.tsx
// Descrizione: Orchestratore tab Quotes post-refactor (delegato a Step components).
// Responsabilità: Gestire fetch (React Query) + stato wizard e instradare ai passi.
// Utilizzo: <QuotesScreen leagueId={...} />

import { useQuery } from '@tanstack/react-query';
import React, { useCallback, useEffect, useMemo } from 'react';
import { Alert, View, StyleSheet, Text } from 'react-native';

// Import core utilities
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni (alphabetical by path)
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Step1 } from '../components/steps/Step1';
import { Step2 } from '../components/steps/Step2';
import { Step3 } from '../components/steps/Step3';
import { Step4 } from '../components/steps/Step4';
import { Step5 } from '../components/steps/Step5';
import { Step6 } from '../components/steps/Step6';
import { Step7 } from '../components/steps/Step7';
// (tokens rimossi: styling delegato ai componenti Step)
import { SCOPE, SCREEN_SCOPE } from '../constants/scope';
import { tokens } from '../constants/tokens';
import { type QuotesStep, useQuotesFlow } from '../hooks/useQuotesFlow';
import { registerQuotesI18n } from '../i18n/register';
import { getUpcomingMatchesForNextRound, getPlayersByTeam, getMockBookmakers } from '../services/queries';
import { queryKeys } from '../services/queryKeys';
import type { Fixture, Player, Bookmaker } from '../services/schemas';
import { buildAnalyticsRefs } from '../utils/analyticsPrivacy';

export type QuotesScreenProps = { leagueId: string };

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingMessage: {
    marginBottom: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.lg,
  },
  loadingText: {
    color: tokens.colors.textMuted,
    fontSize: 12,
  },
  resetBar: {
    borderTopColor: tokens.colors.divider,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
  },
  resetText: {
    color: tokens.colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
});

function useQuotesScreenLogging(state: ReturnType<typeof useQuotesFlow>['state']) {
  useEffect(() => {
    if (state.match) logger.info?.(`${SCREEN_SCOPE}.match.selected`, { matchId: state.match.id });
  }, [state.match]);
  useEffect(() => {
    if (state.category)
      logger.info?.(`${SCREEN_SCOPE}.category.selected`, { category: state.category });
  }, [state.category]);
  useEffect(() => {
    if (state.team) logger.info?.(`${SCREEN_SCOPE}.team.selected`, { teamId: state.team.id });
  }, [state.team]);
  useEffect(() => {
    if (state.player)
      logger.info?.(`${SCREEN_SCOPE}.player.selected`, { playerId: state.player.id });
  }, [state.player]);
  useEffect(() => {
    if (state.stat) logger.info?.(`${SCREEN_SCOPE}.stat.selected`, { stat: state.stat });
  }, [state.stat]);
  useEffect(() => {
    if (state.betType)
      logger.info?.(`${SCREEN_SCOPE}.betType.selected`, { betType: state.betType });
  }, [state.betType]);
  useEffect(() => {
    if (state.filter) logger.info?.(`${SCREEN_SCOPE}.filter.selected`, { filter: state.filter });
  }, [state.filter]);
}

export function QuotesScreen({ leagueId }: QuotesScreenProps) {
  // Registrazione risorse i18n modulo quotes (una sola volta)
  registerQuotesI18n();
  const { state, actions, resetToStep, breadcrumbs, availableFilters } = useQuotesFlow({
    leagueId,
    persistSession: true,
  });

  useEffect(() => {
    track(`${SCOPE}.Opened`, buildAnalyticsRefs({ leagueId }));
  }, [leagueId]);

  useQuotesScreenLogging(state);

  const handleBreadcrumbPress = useCallback(
    (toStep: QuotesStep) => {
      const currentStep = state.step;

      // Se si va avanti o si torna indietro di un solo step, nessuna conferma
      if (toStep >= currentStep || currentStep - toStep <= 1) {
        resetToStep(toStep);
        return;
      }

      // Salto indietro "grande": chiedi conferma
      Alert.alert(
        'Tornare indietro?',
        'Se torni a questo passo perderai le scelte fatte negli step successivi.',
        [
          { text: 'Annulla', style: 'cancel' },
          {
            text: 'Sì, torna indietro',
            style: 'destructive',
            onPress: () => resetToStep(toStep),
          },
        ],
      );
    },
    [resetToStep, state.step],
  );

  // Step1 - Partite
  const matchesQ = useQuery({
    queryKey: queryKeys.matches.byLeague(leagueId),
    queryFn: () => getUpcomingMatchesForNextRound(leagueId),
  });

  // Step4 - Giocatori
  const teamId = state.team?.id ?? '';
  const playersQ = useQuery({
    queryKey: teamId ? queryKeys.players.byTeam(teamId) : (['noop'] as const),
    queryFn: () => getPlayersByTeam(teamId),
    enabled: state.category === 'Giocatore' && teamId !== '',
  });

  // Step7 - Bookmakers
  const category = state.category ?? 'Partita';
  const bookmakersQ = useQuery({
    queryKey: queryKeys.bookmakers.current(
      `${category}:${state.stat ?? 'NA'}:${state.betType ?? 'NA'}:${state.filter ?? 'NA'}`,
    ),
    queryFn: () => getMockBookmakers(category),
    enabled: state.step === 7,
  });

  const globalLoadingMessage = useMemo(() => {
    if (state.step === 1 && matchesQ.isPending) return 'Sto caricando le partite…';
    if (state.step === 4 && playersQ.isPending) return 'Sto caricando i giocatori…';
    if (state.step === 7 && bookmakersQ.isPending) return 'Sto caricando le quote dai bookmaker…';
    return null;
  }, [bookmakersQ.isPending, matchesQ.isPending, playersQ.isPending, state.step]);

  // Logging errori
  useEffect(() => {
    if (matchesQ.isError) logger.error(`${SCREEN_SCOPE}.matches.error`, { leagueId });
    else if (!matchesQ.isLoading && (matchesQ.data?.length ?? 0) === 0)
      logger.info?.(`${SCREEN_SCOPE}.matches.empty`, { leagueId });
  }, [matchesQ.isError, leagueId, matchesQ.isLoading, matchesQ.data]);
  useEffect(() => {
    if (!matchesQ.data || matchesQ.isFetching) return;
    const matches = matchesQ.data as Array<Pick<Fixture, 'id'>>;
    if (state.match && !matches.some((m) => m.id === state.match?.id)) {
      actions.resetAll();
    }
  }, [actions, matchesQ.data, matchesQ.isFetching, state.match]);
  useEffect(() => {
    if (playersQ.isError && teamId) logger.error(`${SCREEN_SCOPE}.players.error`, { teamId });
    else if (teamId && !playersQ.isLoading && (playersQ.data?.length ?? 0) === 0)
      logger.info?.(`${SCREEN_SCOPE}.players.empty`, { teamId });
  }, [playersQ.isError, teamId, playersQ.isLoading, playersQ.data]);
  useEffect(() => {
    if (state.category !== 'Giocatore') return;
    if (!playersQ.data || playersQ.isFetching) return;
    const players = playersQ.data as Array<Pick<Player, 'id'>>;
    if (state.player && !players.some((p) => p.id === state.player?.id)) {
      resetToStep(4);
    }
  }, [playersQ.data, playersQ.isFetching, resetToStep, state.category, state.player]);
  useEffect(() => {
    if (bookmakersQ.isError && state.step === 7)
      logger.error(`${SCREEN_SCOPE}.bookmakers.error`, {
        category: state.category,
        stat: state.stat,
        betType: state.betType,
        filter: state.filter,
      });
    else if (state.step === 7 && !bookmakersQ.isLoading && (bookmakersQ.data?.length ?? 0) === 0)
      logger.info?.(`${SCREEN_SCOPE}.bookmakers.empty`, {
        category: state.category,
        stat: state.stat,
        betType: state.betType,
        filter: state.filter,
      });
  }, [
    bookmakersQ.isError,
    state.step,
    state.category,
    state.stat,
    state.betType,
    state.filter,
    bookmakersQ.isLoading,
    bookmakersQ.data,
  ]);

  const renderStep = () => {
    switch (state.step) {
      case 1:
        return (
          <Step1
            matches={
              (matchesQ.data ?? []) as Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>>
            }
            isLoading={matchesQ.isLoading}
            isError={matchesQ.isError}
            onRetry={matchesQ.refetch}
            onSelect={actions.selectMatch}
          />
        );
      case 2:
        return <Step2 onPick={actions.selectCategory} />;
      case 3:
        return <Step3 match={state.match} onSelect={actions.selectTeam} />;
      case 4:
        return (
          <Step4
            players={
              (playersQ.data ?? []) as Array<
                Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'>
              >
            }
            isLoading={playersQ.isLoading}
            isError={playersQ.isError}
            onRetry={playersQ.refetch}
            onSelect={actions.selectPlayer}
            teamName={state.team?.name}
            positionFilter={state.positionFilter}
            setPositionFilter={actions.setPositionFilter}
          />
        );
      case 5:
        return <Step5 category={state.category} onPick={actions.selectStat} />;
      case 6:
        return <Step6 onPick={actions.selectBetType} />;
      case 7:
        return (
          <Step7
            bookmakers={(bookmakersQ.data ?? []) as Bookmaker[]}
            isLoading={bookmakersQ.isLoading}
            isError={bookmakersQ.isError}
            onRetry={bookmakersQ.refetch}
            filter={state.filter}
            setFilter={actions.setFilter}
            betType={state.betType}
            category={state.category}
            filters={availableFilters}
          />
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {state.step > 1 && <Breadcrumbs items={breadcrumbs} onPress={handleBreadcrumbPress} />}
      {globalLoadingMessage && (
        <View style={styles.loadingMessage}>
          <Text style={styles.loadingText}>{globalLoadingMessage}</Text>
        </View>
      )}
      {renderStep()}
      <View style={styles.resetBar}>
        <Text
          accessibilityRole="button"
          accessibilityLabel="Azzera selezioni quote"
          style={styles.resetText}
          onPress={() => {
            Alert.alert(
              'Azzera tutto?',
              'Questo cancellerà tutte le selezioni e la sessione salvata per questa lega.',
              [
                { text: 'Annulla', style: 'cancel' },
                {
                  text: 'Sì, azzera',
                  style: 'destructive',
                  onPress: () => actions.resetAll(),
                },
              ],
            );
          }}
        >
          Tocca qui per azzerare tutte le selezioni
        </Text>
      </View>
    </View>
  );
}
