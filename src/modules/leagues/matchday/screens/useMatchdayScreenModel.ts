// File: src/modules/leagues/matchday/screens/useMatchdayScreenModel.ts
// Descrizione: Stato, dati derivati e telemetria della tab "Giornata".

import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';
import { isFinalStatus } from '@/shared/utils/matchStatus';
import { track } from '@/src/core/analytics';
import { isLeaguesMatchdayEnabled } from '@/src/core/flags';
import { useLocale } from '@/src/core/i18n';
import { formatRoundLabel as formatSharedRoundLabel } from '@/src/shared/utils/roundLabels';

import { useLeagueMatchdayReadModel, useMatchdayOdds } from '../hooks/useMatchdayMatches';
import { md, registerMatchdayI18n } from '../i18n/register';
import { formatDateRange } from '../utils/format';
import { isLiveStatus } from '../utils/isLiveStatus';

import type { MatchdayScreenProps } from './MatchdayScreen';

const EMPTY_ROUNDS: string[] = [];

type MatchdayStyles = {
  container: ViewStyle;
  scrollContent: ViewStyle;
  toolbar: {
    arrowButton: ViewStyle;
    arrowButtonDisabled: ViewStyle;
    container: ViewStyle;
    roundButton: ViewStyle;
    roundLabelRow: ViewStyle;
    roundSubtitle: TextStyle;
    roundTitle: TextStyle;
  };
};

function useMatchdayStyles(): MatchdayStyles {
  const theme = useAppTheme();

  return useMemo(
    () => ({
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
      },
      scrollContent: { paddingBottom: theme.spacing['6xl'] },
      toolbar: {
        arrowButton: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          height: 36,
          justifyContent: 'center',
          width: 36,
        },
        arrowButtonDisabled: { opacity: 0.4 },
        container: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
          marginBottom: theme.spacing.md,
          marginTop: theme.spacing.xs,
        },
        roundButton: { alignItems: 'center', flex: 1, minWidth: 0 },
        roundLabelRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
          justifyContent: 'center',
        },
        roundSubtitle: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.xs,
          marginTop: 2,
        },
        roundTitle: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.md,
          maxWidth: '90%',
          textAlign: 'center',
        },
      },
    }),
    [theme],
  );
}

function useScopedRoundState(scopeKey: string) {
  const [selectedRound, setSelectedRound] = useState('');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [stateScopeKey, setStateScopeKey] = useState(scopeKey);
  const isCurrentScope = stateScopeKey === scopeKey;

  if (!isCurrentScope) {
    setStateScopeKey(scopeKey);
    setSelectedRound('');
    setSheetVisible(false);
  }

  return {
    selectedRound: isCurrentScope ? selectedRound : '',
    setSelectedRound,
    setSheetVisible,
    sheetVisible: isCurrentScope ? sheetVisible : false,
  };
}

function useRoundNavigation(rounds: string[], currentRound: string) {
  return useMemo(() => {
    const validRounds = rounds.filter((round): round is string => typeof round === 'string');
    const index = validRounds.indexOf(currentRound);

    return {
      nextRound: index >= 0 && index < validRounds.length - 1 ? validRounds[index + 1] : undefined,
      prevRound: index > 0 ? validRounds[index - 1] : undefined,
    };
  }, [currentRound, rounds]);
}

function useRoundSubtitle(fixtures: unknown, locale: string) {
  return useMemo(() => {
    const list = Array.isArray(fixtures) ? (fixtures as Array<{ date?: string }>) : [];
    const timestamps = list
      .map((fixture) => new Date(fixture.date ?? '').getTime())
      .filter((milliseconds) => Number.isFinite(milliseconds))
      .sort((left, right) => left - right);
    const firstTimestamp = timestamps[0];
    const lastTimestamp = timestamps[timestamps.length - 1];

    if (firstTimestamp === undefined || lastTimestamp === undefined) return null;

    return formatDateRange(
      new Date(firstTimestamp).toISOString(),
      new Date(lastTimestamp).toISOString(),
      locale,
    );
  }, [fixtures, locale]);
}

export function useMatchdayScreenModel({
  leagueId,
  seasonId,
  isDomesticCup = false,
}: MatchdayScreenProps) {
  registerMatchdayI18n();
  const locale = useLocale();
  const enabled = isLeaguesMatchdayEnabled();
  const styles = useMatchdayStyles();
  const roundState = useScopedRoundState(`${leagueId}:${seasonId ?? ''}`);
  const matchdayQ = useLeagueMatchdayReadModel(leagueId, roundState.selectedRound, {
    enabled,
    mode: isDomesticCup ? 'domestic_cup' : 'classic',
    ...(seasonId !== undefined ? { seasonId } : {}),
  });
  const currentRound =
    roundState.selectedRound || matchdayQ.data?.selectedRound || matchdayQ.data?.defaultRound || '';
  const defaultRound = matchdayQ.data?.defaultRound ?? null;
  const rounds = matchdayQ.data?.rounds ?? EMPTY_ROUNDS;
  const fixtures = useMemo(() => matchdayQ.data?.fixtures ?? [], [matchdayQ.data?.fixtures]);
  const displayedRounds = useMemo(
    () => rounds.filter((round): round is string => typeof round === 'string'),
    [rounds],
  );
  const { nextRound, prevRound } = useRoundNavigation(rounds, currentRound);
  const roundSubtitle = useRoundSubtitle(fixtures, locale);
  const upcomingFixtureIds = useMemo(
    () =>
      (Array.isArray(fixtures) ? fixtures : [])
        .filter(
          (fixture) =>
            !isFinalStatus((fixture as { status?: string }).status) &&
            !isLiveStatus((fixture as { status?: string }).status),
        )
        .map((fixture) => String((fixture as { id: string | number }).id)),
    [fixtures],
  );
  const oddsQ = useMatchdayOdds(upcomingFixtureIds, { enabled: enabled && !isDomesticCup });
  const formatRoundLabel = useCallback(
    (round: string) => formatSharedRoundLabel(round, { isDomesticCup, translate: md }),
    [isDomesticCup],
  );
  const matchdayPerf = useMemo(() => {
    const status = !enabled
      ? 'disabled'
      : matchdayQ.error
        ? 'error'
        : fixtures.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        domesticCup: isDomesticCup,
        fixturesCount: fixtures.length,
        oddsCount: Object.keys(oddsQ.data ?? {}).length,
        roundsCount: displayedRounds.length,
      },
      status,
    } as const;
  }, [
    displayedRounds.length,
    enabled,
    fixtures.length,
    isDomesticCup,
    matchdayQ.error,
    oddsQ.data,
  ]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Matchday.Perf.Open',
    loading: enabled ? matchdayQ.isLoading : false,
    metrics: matchdayPerf.metrics,
    scope: 'leagues.matchday',
    status: matchdayPerf.status,
  });
  useEffect(() => {
    if (!isLeaguesMatchdayEnabled()) return;
    track('Leagues.Matchday.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [leagueId, seasonId]);

  const onRefresh = useCallback(async () => {
    await matchdayQ.refetch();
  }, [matchdayQ]);
  const onNavigate = useCallback(
    (matchId: string, status?: string) => {
      track('Leagues.Matchday.Navigate.Match', { leagueId, matchId, seasonId: seasonId ?? null });
      router.push(matchEntryHref(matchId, { status }));
    },
    [leagueId, seasonId],
  );
  const onSelectRound = useCallback(
    (round: string) => {
      roundState.setSelectedRound(round);
      roundState.setSheetVisible(false);
    },
    [roundState],
  );

  return {
    currentRound,
    defaultRound,
    displayedRounds,
    enabled,
    fixtures,
    formatRoundLabel,
    isDomesticCup,
    matchdayQ,
    nextRound,
    oddsMap: oddsQ.data,
    onNavigate,
    onRefresh,
    onSelectRound,
    prevRound,
    refreshing: Boolean(matchdayQ.isFetching && !matchdayQ.isLoading),
    roundSubtitle,
    setSelectedRound: roundState.setSelectedRound,
    setSheetVisible: roundState.setSheetVisible,
    sheetVisible: roundState.sheetVisible,
    styles,
  };
}
