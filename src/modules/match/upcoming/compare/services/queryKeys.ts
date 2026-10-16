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

export type CompareClassicModelKeyParams = Omit<CompareStatsKeyParams, 'filterMode'> & {
  fixtureId?: string | number | null;
};

export const compareClassicModelKey = (p: CompareClassicModelKeyParams) =>
  [
    'match',
    'prematch',
    'compare',
    'classic-model-inputs',
    p.leagueId,
    p.seasonId ?? 'season:unknown',
    p.homeTeamId,
    p.awayTeamId,
    p.fixtureId ?? 'fixture:unknown',
  ] as const;

export const compareStatMarketsKey = (p: Omit<CompareStatsKeyParams, 'filterMode'>) =>
  [
    'match',
    'prematch',
    'compare',
    'stat-markets-data',
    p.leagueId,
    p.seasonId ?? 'season:unknown',
    p.homeTeamId,
    p.awayTeamId,
  ] as const;

export const compareV2Key = (fixtureId: string | number | null | undefined) =>
  ['match', 'prematch', 'compare', 'v2', fixtureId ?? 'fixture:unknown'] as const;
