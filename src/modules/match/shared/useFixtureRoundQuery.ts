// File: src/modules/match/shared/useFixtureRoundQuery.ts
// Descrizione: Query TanStack per fixtures.round (gate "prima giornata"). Non-bloccante.

import { useQuery } from '@tanstack/react-query';

import { getFixtureRound } from './getFixtureRound';

export function useFixtureRoundQuery(fixtureId?: string | number | null) {
  const hasId = fixtureId !== null && fixtureId !== undefined && fixtureId !== '';
  return useQuery<string | null, Error>({
    queryKey: ['match', 'fixtureRound', hasId ? String(fixtureId) : null],
    queryFn: () => getFixtureRound(fixtureId as string | number),
    enabled: hasId,
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
