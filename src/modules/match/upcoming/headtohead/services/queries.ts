// File: src/modules/match/upcoming/headtohead/services/queries.ts
// Descrizione: Hook TanStack Query per i servizi del testa a testa e il contesto rivalita.
// Responsabilità: Incapsulare chiavi, cache e abilitazione condizionale.
// Utilizzo: Consumati esclusivamente da useHeadToHead.

import { useQuery } from '@tanstack/react-query';

import type { H2HMeeting } from '../types/domain';

import type { BaselineMatchesResult } from './getBaselineMatches';
import { getBaselineMatches } from './getBaselineMatches';
import type { GoalsByFixture } from './getHeadToHeadGoals';
import { getHeadToHeadGoals } from './getHeadToHeadGoals';
import { getHeadToHeadMeetings } from './getHeadToHeadMeetings';
import type { ContinuityByFixture } from './getSquadContinuity';
import { getSquadContinuity } from './getSquadContinuity';
import type { TeamRivalryLookup } from './getTeamRivalry';
import { getTeamRivalry } from './getTeamRivalry';
import {
  headToHeadBaselineKey,
  headToHeadContinuityKey,
  headToHeadGoalsKey,
  headToHeadMeetingsKey,
  headToHeadRivalryKey,
} from './queryKeys';

/** Lo storico cambia solo quando finisce una partita: cache lunga. */
const LONG_STALE = 30 * 60_000;
const LONG_GC = 60 * 60_000;
const RIVALRY_STALE = 24 * 60 * 60_000;
const RIVALRY_GC = 48 * 60 * 60_000;

type PairParams = { homeTeamId: string; awayTeamId: string; enabled?: boolean };

export function useHeadToHeadMeetingsQuery(params: PairParams) {
  const { enabled = true, homeTeamId, awayTeamId } = params;
  return useQuery<H2HMeeting[], Error>({
    queryKey: headToHeadMeetingsKey({ homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getHeadToHeadMeetings({ homeTeamId, awayTeamId, signal }),
    staleTime: LONG_STALE,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(homeTeamId && awayTeamId),
  });
}

export function useHeadToHeadGoalsQuery(params: { fixtureIds: number[]; enabled?: boolean }) {
  const { enabled = true, fixtureIds } = params;
  return useQuery<GoalsByFixture, Error>({
    queryKey: headToHeadGoalsKey({ fixtureIds }),
    queryFn: ({ signal }: { signal: AbortSignal }) => getHeadToHeadGoals({ fixtureIds, signal }),
    staleTime: LONG_STALE,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && fixtureIds.length > 0,
  });
}

export function useHeadToHeadContinuityQuery(params: PairParams & { fixtureIds: number[] }) {
  const { enabled = true, fixtureIds, homeTeamId, awayTeamId } = params;
  return useQuery<ContinuityByFixture, Error>({
    queryKey: headToHeadContinuityKey({ fixtureIds, homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getSquadContinuity({ fixtureIds, homeTeamId, awayTeamId, signal }),
    staleTime: LONG_STALE,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && fixtureIds.length > 0 && Boolean(homeTeamId && awayTeamId),
  });
}

export function useHeadToHeadBaselineQuery(params: PairParams) {
  const { enabled = true, homeTeamId, awayTeamId } = params;
  return useQuery<BaselineMatchesResult, Error>({
    queryKey: headToHeadBaselineKey({ homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getBaselineMatches({ homeTeamId, awayTeamId, signal }),
    staleTime: 10 * 60_000,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(homeTeamId && awayTeamId),
  });
}

export function useHeadToHeadRivalryQuery(params: PairParams) {
  const { enabled = true, homeTeamId, awayTeamId } = params;
  return useQuery<TeamRivalryLookup, Error>({
    queryKey: headToHeadRivalryKey({ homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getTeamRivalry({ homeTeamId, awayTeamId, signal }),
    staleTime: RIVALRY_STALE,
    gcTime: RIVALRY_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(homeTeamId && awayTeamId),
  });
}
