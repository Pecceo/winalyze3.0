// File: src/modules/leagues/research/services/queryKeys.ts
// Descrizione: Query keys per la ricerca giocatori.

import type { ResearchCategory } from '../types';

export const researchKeys = {
  all: ['leagues', 'research'] as const,
  search: (
    leagueId: string,
    seasonId: number | null | undefined,
    category: ResearchCategory,
    positionTypeId: number,
    minMatches: number,
    minNoEventMatches: number,
    avgThreshold: number,
  ) =>
    [
      ...researchKeys.all,
      'search',
      leagueId,
      seasonId ?? 'none',
      category,
      positionTypeId,
      minMatches,
      minNoEventMatches,
      avgThreshold,
    ] as const,
  basePlayers: (leagueId: string, seasonId: number | null | undefined, positionTypeId: number) =>
    [...researchKeys.all, 'basePlayers', leagueId, seasonId ?? 'none', positionTypeId] as const,
  matchStats: (leagueId: string, seasonId: number | null | undefined) =>
    [...researchKeys.all, 'matchStats', leagueId, seasonId ?? 'none'] as const,
};
