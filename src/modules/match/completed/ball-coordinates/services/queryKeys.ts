// File: src/modules/match/completed/ball-coordinates/services/queryKeys.ts
// Descrizione: Factory per generare le chiavi TanStack Query del modulo.
// Responsabilità: Esporre chiavi consistenti per cache/invalidation con filtro squadra.
// Utilizzo: Importato dagli hook per orchestrare il fetching.

export const queryKeys = {
  matchCompletedBallCoordinates: (fixtureId: string | number) =>
    ['match', 'completed', 'ballCoordinates', String(fixtureId)] as const,
  matchCompletedBallCoordinatesRaw: (fixtureId: string | number) =>
    ['match', 'completed', 'ballCoordinates', String(fixtureId), 'all'] as const,
};
