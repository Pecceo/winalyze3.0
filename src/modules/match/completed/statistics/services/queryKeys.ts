// File: src/modules/match/completed/statistics/services/queryKeys.ts
// Descrizione: Factory per generare le chiavi TanStack Query della feature.
// Responsabilità: Restituire chiavi consistenti per cache/invalidation.
// Utilizzo: import { queryKeys } da hooks e servizi del modulo.

export const queryKeys = {
  matchCompletedStatistics: (fixtureId: string | number) =>
    ['match', 'completed', 'statistics', String(fixtureId)] as const,
};
