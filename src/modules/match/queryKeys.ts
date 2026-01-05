// File: src/modules/match/queryKeys.ts
// Descrizione: Factory di chiavi TanStack Query a livello dominio "match".
// Responsabilità: Centralizzare la generazione di chiavi per caching/invalidation coerenti tra i sotto-moduli.
// Utilizzo: Importare { queryKeys } nei sotto-moduli (es. upcoming/compare) invece di definire chiavi locali.

import type { FilterMode } from './upcoming/compare/types/filters';

type CompareParams = {
  leagueId: string;
  homeTeamId: string;
  awayTeamId: string;
  filterMode: FilterMode;
};

export const queryKeys = {
  compareStats: (p: CompareParams) =>
    ['match', 'prematch', 'compare', p.leagueId, p.homeTeamId, p.awayTeamId, p.filterMode] as const,
} as const;
