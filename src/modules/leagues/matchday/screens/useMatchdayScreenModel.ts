// File: src/modules/leagues/matchday/screens/useMatchdayScreenModel.ts
// Descrizione: Stato, dati derivati e telemetria della tab "Giornata".

import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';
import { getMatchPhase, normalizeMatchStatus } from '@/shared/utils/matchStatus';
import { track } from '@/src/core/analytics';
import { isLeaguesMatchdayEnabled } from '@/src/core/flags';
import { useLocale } from '@/src/core/i18n';
import { formatRoundLabel as formatSharedRoundLabel } from '@/src/shared/utils/roundLabels';

import {
  useLeagueMatchdayReadModel,
  useLeagueRecoveryFixtures,
  useLeagueScheduleIndex,
} from '../hooks/useMatchdayMatches';
import { md, registerMatchdayI18n } from '../i18n/register';
import { buildCrossRoundRecoveryReadModel } from '../services/crossRoundRecoveryReadModel';
import {
  collectCrossRoundTemporalCandidates,
  selectCrossRoundRecoveryReferences,
} from '../services/crossRoundTemporalCandidates';
import { buildSelectedRoundRecoveryReadModel } from '../services/recoveryReadModel';
import type { MatchdayRoundMetadata } from '../services/schemas';
import { formatDateRange } from '../utils/format';

import type { MatchdayScreenProps } from './MatchdayScreen';

const EMPTY_ROUNDS: string[] = [];
const MATCHDAY_COLORS = {
  background: '#07111E',
  border: '#2D4962',
  button: '#0E1B2B',
  buttonInner: '#0B1725',
  glow: '#42DCC2',
  subtitle: '#AAB9CD',
};

type MatchdayStyles = {
  container: ViewStyle;
  scrollContent: ViewStyle;
  toolbar: {
    arrowButton: ViewStyle;
    arrowButtonDisabled: ViewStyle;
    container: ViewStyle;
    roundButton: ViewStyle;
    roundButtonInner: ViewStyle;
    roundLabelRow: ViewStyle;
    roundSubtitle: TextStyle;
    roundTitle: TextStyle;
    selectorColumn: ViewStyle;
  };
};

function useMatchdayStyles(): MatchdayStyles {
  const theme = useAppTheme();

  return useMemo(
    () => ({
      container: {
        backgroundColor: MATCHDAY_COLORS.background,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
      },
      scrollContent: { paddingBottom: theme.spacing['6xl'] },
      toolbar: {
        arrowButton: {
          alignItems: 'center',
          backgroundColor: MATCHDAY_COLORS.button,
          borderColor: MATCHDAY_COLORS.border,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          height: 44,
          justifyContent: 'center',
          width: 44,
          shadowColor: MATCHDAY_COLORS.glow,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 3,
        },
        arrowButtonDisabled: { opacity: 0.4 },
        container: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          marginBottom: theme.spacing.lg,
          marginTop: theme.spacing.sm,
        },
        roundButton: {
          alignItems: 'center',
          backgroundColor: MATCHDAY_COLORS.glow,
          borderRadius: theme.radius.pill,
          flex: 1,
          minHeight: 44,
          justifyContent: 'center',
          minWidth: 0,
          padding: 1.2,
          shadowColor: MATCHDAY_COLORS.glow,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.36,
          shadowRadius: 9,
          elevation: 4,
        },
        roundButtonInner: {
          alignItems: 'center',
          backgroundColor: MATCHDAY_COLORS.buttonInner,
          borderRadius: theme.radius.pill,
          flex: 1,
          justifyContent: 'center',
          minHeight: 42,
          paddingHorizontal: theme.spacing.md,
          width: '100%',
        },
        selectorColumn: { flex: 1, minWidth: 0 },
        roundLabelRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
          justifyContent: 'center',
        },
        roundSubtitle: {
          color: MATCHDAY_COLORS.subtitle,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.xs,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        roundTitle: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.md,
          flex: 1,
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

function useRoundNavigation(
  rounds: string[],
  currentRound: string,
  roundMetadata: Record<string, MatchdayRoundMetadata>,
) {
  return useMemo(() => {
    const validRounds = rounds.filter((round): round is string => typeof round === 'string');
    const index = validRounds.indexOf(currentRound);
    const current = roundMetadata[currentRound];
    if (!current?.orderReliable || current.roundOrder === null) {
      return { nextRound: undefined, prevRound: undefined };
    }
    const adjacentRound = (candidate: string | undefined) => {
      if (!candidate) return undefined;
      const adjacent = roundMetadata[candidate];
      if (
        adjacent?.seasonId !== current.seasonId ||
        adjacent?.stageId !== current.stageId ||
        !adjacent.orderReliable ||
        adjacent.roundOrder === null
      ) return undefined;
      return adjacent;
    };
    const previousKey = index > 0 ? validRounds[index - 1] : undefined;
    const nextKey = index >= 0 && index < validRounds.length - 1 ? validRounds[index + 1] : undefined;
    const previous = adjacentRound(previousKey);
    const next = adjacentRound(nextKey);
    const currentOrder = current.roundOrder;
    const previousOrder = previous?.roundOrder;
    const nextOrder = next?.roundOrder;

    return {
      nextRound: next && nextOrder !== null && nextOrder !== undefined && nextOrder === currentOrder + 1
        ? nextKey
        : undefined,
      prevRound: previous && previousOrder !== null && previousOrder !== undefined && previousOrder === currentOrder - 1
        ? previousKey
        : undefined,
    };
  }, [currentRound, roundMetadata, rounds]);
}

function useRoundSubtitle(fixtures: unknown, locale: string) {
  return useMemo(() => {
    const list = Array.isArray(fixtures)
      ? (fixtures as Array<{ date?: string; status?: string | null }>).filter(
          (fixture) => {
            const status = normalizeMatchStatus(fixture.status);
            return (
              !['POST', 'POSTPONED', 'UNKNOWN'].includes(status) &&
              getMatchPhase(fixture.status) !== 'unknown'
            );
          },
        )
      : [];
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
  const roundMetadata = matchdayQ.data?.roundMetadata ?? {};
  const fixtures = useMemo(() => matchdayQ.data?.fixtures ?? [], [matchdayQ.data?.fixtures]);
  const selectedRoundMetadata = currentRound ? roundMetadata[currentRound] : undefined;
  const scheduleIndexQ = useLeagueScheduleIndex(
    leagueId,
    selectedRoundMetadata?.seasonId ?? seasonId,
    enabled,
  );
  const recoveryModel = useMemo(
    () => buildSelectedRoundRecoveryReadModel(
      fixtures,
      scheduleIndexQ?.data?.completeness ?? 'unavailable',
      selectedRoundMetadata,
    ),
    [fixtures, scheduleIndexQ?.data?.completeness, selectedRoundMetadata],
  );
  const crossRoundTemporalCandidates = useMemo(
    () => collectCrossRoundTemporalCandidates(scheduleIndexQ?.data, selectedRoundMetadata),
    [scheduleIndexQ?.data, selectedRoundMetadata],
  );
  const crossRoundRecoveryReferences = useMemo(
    () => selectCrossRoundRecoveryReferences(
      crossRoundTemporalCandidates,
      fixtures,
      selectedRoundMetadata,
    ),
    [crossRoundTemporalCandidates, fixtures, selectedRoundMetadata],
  );
  const crossRoundRecoveryFixturesQ = useLeagueRecoveryFixtures(
    leagueId,
    selectedRoundMetadata?.seasonId,
    crossRoundRecoveryReferences.map((reference) => reference.fixtureId),
    enabled,
  );
  const crossRoundRecoveryModel = useMemo(
    () => buildCrossRoundRecoveryReadModel(
      crossRoundRecoveryReferences,
      crossRoundRecoveryFixturesQ.data ?? [],
      fixtures,
      selectedRoundMetadata,
      roundMetadata,
      crossRoundRecoveryFixturesQ.error
        ? 'error'
        : crossRoundRecoveryFixturesQ.isLoading && crossRoundRecoveryReferences.length > 0
          ? 'pending'
          : 'ready',
    ),
    [
      crossRoundRecoveryReferences,
      crossRoundRecoveryFixturesQ.data,
      crossRoundRecoveryFixturesQ.error,
      crossRoundRecoveryFixturesQ.isLoading,
      fixtures,
      selectedRoundMetadata,
      roundMetadata,
    ],
  );
  const combinedRecoveryModel = useMemo(() => ({
    completeness: recoveryModel.completeness,
    events: [...recoveryModel.events, ...crossRoundRecoveryModel.events],
    provenance: [recoveryModel.provenance, crossRoundRecoveryModel.provenance].filter(Boolean).join(';'),
  }), [recoveryModel, crossRoundRecoveryModel]);
  const displayedRounds = useMemo(
    () => rounds.filter((round): round is string => typeof round === 'string'),
    [rounds],
  );
  const { nextRound, prevRound } = useRoundNavigation(rounds, currentRound, roundMetadata);
  const roundSubtitle = useRoundSubtitle(fixtures, locale);
  const formatRoundLabel = useCallback(
    (round: string) => {
      const metadata = roundMetadata[round];
      // `round` is a canonical season:stage:round key. During a round switch,
      // query data can briefly still contain metadata for the previous round;
      // never let an internal key escape into the visible label.
      if (!metadata) return md('roundLoading', 'Turno');
      const rawMetadataLabel = metadata.roundLabel.trim();
      const isCanonicalRoundKey = /^\d+:[^:]+:[^:]+$/.test(round);
      const isInternalMetadataLabel = /^\d+:[^:]+:[^:]+$/.test(rawMetadataLabel);
      const isRoundIdLabel = rawMetadataLabel === metadata.roundId ||
        rawMetadataLabel.toLowerCase() === `turno ${metadata.roundId}`.toLowerCase();
      const metadataLabel = (isInternalMetadataLabel || isRoundIdLabel)
        ? (metadata.orderReliable && metadata.roundOrder !== null ? String(metadata.roundOrder) : '')
        : rawMetadataLabel;
      if (
        (isCanonicalRoundKey && rawMetadataLabel === round) ||
        !metadataLabel
      ) {
        return md('roundLoading', 'Turno');
      }
      const roundLabel = formatSharedRoundLabel(metadataLabel, {
        isDomesticCup,
        translate: md,
      });
      return roundLabel;
    },
    [isDomesticCup, roundMetadata],
  );
  const isNumericRound = useCallback(
    (round: string) => {
      const metadata = roundMetadata[round];
      return Boolean(metadata?.orderReliable && metadata.roundOrder !== null);
    },
    [roundMetadata],
  );
  const stageKeyForRound = useCallback(
    (round: string) => {
      const metadata = roundMetadata[round];
      return metadata ? `${metadata.seasonId}:${metadata.stageId}` : 'unknown-stage';
    },
    [roundMetadata],
  );
  const stageLabelForRound = useCallback(
    (round: string) => {
      const metadata = roundMetadata[round];
      const stageLabel = metadata?.stageLabel?.trim();
      return stageLabel && stageLabel !== metadata?.stageId && !/^\d+:[^:]+:[^:]+$/.test(stageLabel)
        ? stageLabel
        : '';
    },
    [roundMetadata],
  );
  const roundCellLabel = useCallback(
    (round: string) => {
      const metadata = roundMetadata[round];
      return String(metadata?.orderReliable && metadata.roundOrder !== null ? metadata.roundOrder : '—');
    },
    [roundMetadata],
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
    (matchId: string, status?: string | null) => {
      track('Leagues.Matchday.Navigate.Match', { leagueId, matchId, seasonId: seasonId ?? null });
      router.push(matchEntryHref(matchId, { status: status ?? undefined }));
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
    crossRoundTemporalCandidates,
    defaultRound,
    displayedRounds,
    enabled,
    fixtures,
    formatRoundLabel,
    isNumericRound,
    roundCellLabel,
    stageKeyForRound,
    stageLabelForRound,
    isDomesticCup,
    matchdayQ,
    nextRound,
    onNavigate,
    onRefresh,
    onSelectRound,
    prevRound,
    recoveryModel: combinedRecoveryModel,
    refreshing: Boolean(matchdayQ.isFetching && !matchdayQ.isLoading),
    roundSubtitle,
    setSelectedRound: roundState.setSelectedRound,
    setSheetVisible: roundState.setSheetVisible,
    sheetVisible: roundState.sheetVisible,
    styles,
  };
}
