// File: src/modules/match/upcoming/combined-formations/services/queryKeys.ts
// Descrizione: Chiavi TanStack Query per il modulo Combined Formations.
// Responsabilità: Centralizzare la generazione delle queryKey per lineups e aggregati.
// Utilizzo: Importate dalle query del modulo per caching e invalidation.

export const combinedLineupsKey = (matchId: string | number) =>
  ['match', 'prematch', 'combined', 'lineups', String(matchId)] as const;

export const combinedNormalizedLineupsKey = (
  matchId: string | number,
  homeId: string | number,
  awayId: string | number,
  seasonId?: string | number | null,
) =>
  [
    'match',
    'prematch',
    'combined',
    'lineupsNormalized',
    String(matchId),
    String(homeId),
    String(awayId),
    seasonId ?? 'season:unknown',
  ] as const;

export const combinedFrequentKey = (homeId: string | number, awayId: string | number) =>
  ['match', 'prematch', 'combined', 'frequent', String(homeId), String(awayId)] as const;

export const combinedPlayerAggKey = (
  idsHash: string,
  leagueId?: string | number | null,
  seasonId?: string | number | null,
) =>
  [
    'match',
    'prematch',
    'combined',
    'playerAgg',
    leagueId ?? 'league:unknown',
    seasonId ?? 'season:unknown',
    idsHash,
  ] as const;

export const combinedPlayerStatsKey = (matchId: string | number, playerId?: string | number) =>
  ['match', 'prematch', 'combined', 'playerStats', String(matchId), playerId ?? 'all'] as const;
