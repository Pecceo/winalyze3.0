// File: src/modules/match/upcoming/compare/services/queryKeys.ts
// Descrizione: Factory per le chiavi di TanStack Query del modulo Compare Pre-Match.
// Responsabilità: Generare chiavi stabili e tipizzate per caching/invalidation.
// Utilizzo: Usato dai hook di query (useCompareStatsQuery) e da invalidateQueries.

import type { FilterMode } from '../types/filters';

export type CompareStatsKeyParams = {
  leagueId: string;
  seasonId?: string | number | null;
  homeTeamId: string;
  awayTeamId: string;
  filterMode: FilterMode;
};

export const compareStatsKey = (p: CompareStatsKeyParams) =>
  [
    'match',
    'prematch',
    'compare',
    p.leagueId,
    p.seasonId ?? 'season:unknown',
    p.homeTeamId,
    p.awayTeamId,
    p.filterMode,
  ] as const;

export const compareHalfTimeCalibrationKey = (p: Omit<CompareStatsKeyParams, 'filterMode'>) =>
  [
    'match',
    'prematch',
    'compare',
    'half-time-calibration',
    p.leagueId,
    p.seasonId ?? 'season:unknown',
    p.homeTeamId,
    p.awayTeamId,
  ] as const;
