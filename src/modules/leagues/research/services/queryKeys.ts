// File: src/modules/leagues/research/services/queryKeys.ts
// Descrizione: Query keys per la ricerca giocatori.

import type { ResearchCategory } from '../types';

const SEARCH_RESULT_FORMAT_VERSION = 'dateTimeCompactV3';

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
      SEARCH_RESULT_FORMAT_VERSION,
      leagueId,
      seasonId ?? 'none',
      category,
      positionTypeId,
      minMatches,
      minNoEventMatches,
      avgThreshold,
    ] as const,
};
