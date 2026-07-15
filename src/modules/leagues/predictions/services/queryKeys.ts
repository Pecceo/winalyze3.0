// File: src/modules/leagues/predictions/services/queryKeys.ts
// Description: Query key factory for leagues/predictions.

export const predictionsQueryKeys = {
  base: ['leagues', 'predictions'] as const,
  // Prefisso per tutte le fixtureCards di una lega (usato per aggregare il track-record).
  fixtureCardsByLeague: (leagueId: number) =>
    ['leagues', 'predictions', 'fixture', leagueId] as const,
  fixtureCards: (leagueId: number, fixtureId: number, status?: string) =>
    ['leagues', 'predictions', 'fixture', leagueId, fixtureId, status ?? 'unknown'] as const,
};

export type PredictionsQueryKey =
  | typeof predictionsQueryKeys.base
  | ReturnType<typeof predictionsQueryKeys.fixtureCardsByLeague>
  | ReturnType<typeof predictionsQueryKeys.fixtureCards>;
