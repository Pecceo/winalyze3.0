// File: src/modules/leagues/predictions/hooks/useFixturePredictions.ts
// Description: Lazy fixture-level predictions query.

import { useQuery } from '@tanstack/react-query';

import { getFixturePredictionCards } from '../services/queries';
import { predictionsQueryKeys } from '../services/queryKeys';
import type { PredictionFixture } from '../types';

function isFinalStatus(status: string) {
  const normalized = status.trim().toUpperCase();
  return normalized === 'FT' || normalized === 'AET' || normalized === 'PEN';
}

export function useFixturePredictions(fixture: PredictionFixture | null, enabled = true) {
  const fixtureId = fixture?.id ?? 0;
  const fixtureStatus = fixture?.status ?? 'unknown';
  const finalFixture = isFinalStatus(fixtureStatus);

  return useQuery({
    queryKey: predictionsQueryKeys.fixtureCards(fixtureId, fixtureStatus),
    enabled: Boolean(fixture && enabled && fixtureId > 0),
    staleTime: finalFixture ? 60 * 60 * 1000 : 5 * 60 * 1000,
    gcTime: finalFixture ? 24 * 60 * 60 * 1000 : 10 * 60 * 1000,
    placeholderData: (prev) => prev,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryFn: async () => {
      if (!fixture) return [];
      return getFixturePredictionCards({
        fixtureId: fixture.id,
        leagueId: fixture.leagueId,
        homeTeam: fixture.homeTeam,
        awayTeam: fixture.awayTeam,
        referee: fixture.referee,
      });
    },
  });
}
