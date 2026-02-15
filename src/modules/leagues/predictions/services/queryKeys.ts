// File: src/modules/leagues/predictions/services/queryKeys.ts
// Description: Query key factory for leagues/predictions.

export const predictionsQueryKeys = {
  base: ['leagues', 'predictions'] as const,
  fixtureCards: (fixtureId: number, status?: string) =>
    ['leagues', 'predictions', 'fixture', fixtureId, status ?? 'unknown'] as const,
};

export type PredictionsQueryKey =
  | typeof predictionsQueryKeys.base
  | ReturnType<typeof predictionsQueryKeys.fixtureCards>;
