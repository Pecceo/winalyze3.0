// File: src/modules/homepage/home/services/queryKeys.ts
// Descrizione: Query keys factory per modulo Home (ex Leagues).

export const leaguesQueryKeys = {
  base: () => ['home', 'leagues'] as const,
  lists: () => [...leaguesQueryKeys.base(), 'list'] as const,
};
