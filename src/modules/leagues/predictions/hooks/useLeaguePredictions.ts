// File: src/modules/leagues/predictions/hooks/useLeaguePredictions.ts
// Description: Orchestrates next-round fixtures for leagues/predictions.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { isLeaguesPredictionsEnabled } from '@/core/flags';
import {
  useDefaultRound,
  useFixtures,
  useRounds,
} from '@/modules/leagues/matchday/hooks/useMatchdayMatches';

import {
  backfillCompletedLeaguePredictions,
  backfillCompletedPredictionsGlobal,
} from '../services/queries';
import { mapPredictionFixtures } from '../services/schemas';

type BackfillRuntimeState = {
  globalBackfillStarted: boolean;
};

const BACKFILL_RUNTIME_STATE_KEY = '__LEAGUES_PREDICTIONS_BACKFILL_RUNTIME_STATE__';

function getBackfillRuntimeState(): BackfillRuntimeState {
  // Avoid shared mutable state during SSR: server-side calls get an ephemeral state.
  if (typeof window === 'undefined') {
    return { globalBackfillStarted: false };
  }

  const carrier = globalThis as typeof globalThis & {
    [BACKFILL_RUNTIME_STATE_KEY]?: BackfillRuntimeState;
  };
  if (!carrier[BACKFILL_RUNTIME_STATE_KEY]) {
    carrier[BACKFILL_RUNTIME_STATE_KEY] = { globalBackfillStarted: false };
  }
  return carrier[BACKFILL_RUNTIME_STATE_KEY];
}

export function resetLeaguePredictionsBackfillStateForTests() {
  const carrier = globalThis as typeof globalThis & {
    [BACKFILL_RUNTIME_STATE_KEY]?: BackfillRuntimeState;
  };
  if (carrier[BACKFILL_RUNTIME_STATE_KEY]) {
    carrier[BACKFILL_RUNTIME_STATE_KEY].globalBackfillStarted = false;
  }
}

export function useLeaguePredictions(leagueId?: string) {
  const enabled = Boolean(leagueId) && isLeaguesPredictionsEnabled();
  const [selectedRound, setSelectedRound] = useState('');
  const backfillStartedForLeagueRef = useRef<string | null>(null);

  const roundsQ = useRounds(leagueId, { enabled });
  const defaultRoundQ = useDefaultRound(leagueId, { enabled });
  const rounds = useMemo(
    () =>
      (roundsQ.data ?? []).filter(
        (round): round is string => typeof round === 'string' && round.trim().length > 0,
      ),
    [roundsQ.data],
  );

  useEffect(() => {
    setSelectedRound('');
  }, [leagueId]);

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

  useEffect(() => {
    if (!enabled) return;
    const runtimeState = getBackfillRuntimeState();
    if (runtimeState.globalBackfillStarted) return;

    runtimeState.globalBackfillStarted = true;
    void backfillCompletedPredictionsGlobal().catch(() => {
      runtimeState.globalBackfillStarted = false;
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !leagueId) return;
    const normalizedLeagueId = String(leagueId).trim();
    if (!normalizedLeagueId) return;
    if (backfillStartedForLeagueRef.current === normalizedLeagueId) return;

    const leagueIdNumber = Math.trunc(Number(normalizedLeagueId));
    if (!Number.isFinite(leagueIdNumber) || leagueIdNumber <= 0) return;

    backfillStartedForLeagueRef.current = normalizedLeagueId;
    void backfillCompletedLeaguePredictions(leagueIdNumber).catch(() => {
      backfillStartedForLeagueRef.current = null;
    });
  }, [enabled, leagueId]);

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
