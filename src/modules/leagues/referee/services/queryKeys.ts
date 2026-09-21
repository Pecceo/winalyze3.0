// File: src/modules/leagues/referee/services/queryKeys.ts
// Descrizione: Factory delle chiavi TanStack Query per il modulo Arbitri.
// Responsabilità: Centralizzare naming delle chiavi per caching/invalidazione.
// Utilizzo: refereeKeys.byLeague(leagueId).

export const refereeKeys = {
  all: ['leagues', 'referee'] as const,
  byLeague: (leagueId: string, seasonId?: string | number | null) =>
    [...refereeKeys.all, String(leagueId), 'season', seasonId ?? 'all'] as const,
  resultsByLeague: (leagueId: string, seasonId?: string | number | null) =>
    [...refereeKeys.all, String(leagueId), 'season', seasonId ?? 'all', 'results'] as const,
};
