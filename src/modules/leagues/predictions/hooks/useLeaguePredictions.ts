// File: src/modules/leagues/predictions/hooks/useLeaguePredictions.ts
// Description: Orchestrates next-round fixtures for leagues/predictions.

import { useCallback, useEffect, useMemo, useState } from 'react';

import { isLeaguesPredictionsEnabled } from '@/core/flags';
import {
  useDefaultRound,
  useFixtures,
  useRounds,
} from '@/modules/leagues/matchday/hooks/useMatchdayMatches';

import { mapPredictionFixtures } from '../services/schemas';

export function resetLeaguePredictionsBackfillStateForTests() {
  // No-op after BUNDLE-24: runtime backfill side effects were removed from hook mount.
}

export function useLeaguePredictions(leagueId?: string, seasonId?: string | number | null) {
  const enabled = Boolean(leagueId) && isLeaguesPredictionsEnabled();
  const [selectedRound, setSelectedRound] = useState('');

  const matchdayScope = useMemo(
    () => ({
      enabled,
      ...(seasonId !== undefined ? { seasonId } : {}),
    }),
    [enabled, seasonId],
  );

  const roundsQ = useRounds(leagueId, matchdayScope);
  const defaultRoundQ = useDefaultRound(leagueId, matchdayScope);
  const rounds = useMemo(
    () =>
      (roundsQ.data ?? []).filter(
        (round): round is string => typeof round === 'string' && round.trim().length > 0,
      ),
    [roundsQ.data],
  );

  useEffect(() => {
    setSelectedRound('');
  }, [leagueId, seasonId]);

  useEffect(() => {
    if (selectedRound) return;

    const preferred = defaultRoundQ.data;
    if (typeof preferred === 'string' && preferred.trim().length > 0) {
      setSelectedRound(preferred);
      return;
    }

    const first = rounds[0];
    if (first) {
      setSelectedRound((previous) => previous || first);
    }
  }, [defaultRoundQ.data, rounds, selectedRound]);

  useEffect(() => {
    if (!selectedRound) return;
    if (rounds.length === 0) return;
    if (rounds.includes(selectedRound)) return;
    setSelectedRound(rounds[0] ?? '');
  }, [rounds, selectedRound]);

  const fixturesQ = useFixtures(leagueId, selectedRound, {
    enabled,
    ...(seasonId !== undefined ? { seasonId } : {}),
    ...(roundsQ.data ? { roundsHint: roundsQ.data } : {}),
    refetchIntervalMs: enabled ? 5 * 60 * 1000 : false,
  });

  const fixtures = useMemo(
    () => mapPredictionFixtures((fixturesQ.data ?? []) as unknown[]),
    [fixturesQ.data],
  );

  const isLoading = roundsQ.isLoading || defaultRoundQ.isLoading || fixturesQ.isLoading;
  const isFetching = roundsQ.isFetching || defaultRoundQ.isFetching || fixturesQ.isFetching;
  const error = roundsQ.error ?? defaultRoundQ.error ?? fixturesQ.error ?? null;
  const { prevRound, nextRound } = useMemo(() => {
    const currentIndex = rounds.indexOf(selectedRound);
    return {
      prevRound: currentIndex > 0 ? rounds[currentIndex - 1] : undefined,
      nextRound:
        currentIndex >= 0 && currentIndex < rounds.length - 1
          ? rounds[currentIndex + 1]
          : undefined,
    };
  }, [rounds, selectedRound]);
  const setRound = useCallback((round: string) => {
    setSelectedRound(round);
  }, []);

  return {
    enabled,
    fixtures,
    rounds,
    round: selectedRound,
    prevRound,
    nextRound,
    setRound,
    isLoading,
    isFetching,
    error,
    refetch: () => Promise.all([roundsQ.refetch(), defaultRoundQ.refetch(), fixturesQ.refetch()]),
  } as const;
}
