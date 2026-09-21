// File: src/modules/match/upcoming/combined-formations/services/queryKeys.ts
// Descrizione: Chiavi TanStack Query del modulo Duelli (combined-formations).
// Responsabilità: Centralizzare la generazione delle queryKey per caching/invalidation.
// Utilizzo: Importate dalle query del modulo.

export const combinedRecentFormKey = (idsHash: string, lastN: number) =>
  ['match', 'prematch', 'combined', 'recentForm', idsHash, lastN] as const;

export const combinedRefereeKey = (
  matchId: string | number,
  leagueId?: string | number | null,
  seasonId?: string | number | null,
) =>
  [
    'match',
    'prematch',
    'combined',
    'referee',
    String(matchId),
    leagueId ?? 'league:unknown',
    seasonId ?? 'season:unknown',
  ] as const;
