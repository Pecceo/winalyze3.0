// File: src/modules/match/upcoming/officials/services/queryKeys.ts
// Descrizione: Factory delle chiavi TanStack Query del modulo officials.
// Responsabilità: Nomi centralizzati per chiavi di cache coerenti.
// Utilizzo: usate nei servizi/hook per caching.
// Query keys TanStack v5 per officials
export const queryKeys = {
  lineups: (matchId: string | number) =>
    ['match', 'prematch', 'officials', 'lineups', String(matchId)] as const,
  playerStats: (matchId: string | number, playerId: string | number) =>
    ['match', 'prematch', 'officials', 'playerStats', String(matchId), String(playerId)] as const,
  unavailable: (matchId: string | number) =>
    ['match', 'prematch', 'officials', 'unavailable', String(matchId)] as const,
  frequent: (homeId: string | number, awayId: string | number) =>
    ['match', 'prematch', 'officials', 'frequent', String(homeId), String(awayId)] as const,
  rosterImportance: (teamId: string | number) =>
    ['match', 'prematch', 'officials', 'roster-importance', String(teamId)] as const,
  idealXi: (
    teamId: string | number,
    leagueId?: string | number | null,
    seasonId?: string | number | null,
  ) =>
    [
      'match',
      'prematch',
      'officials',
      'ideal-xi',
      String(teamId),
      'league',
      leagueId ?? 'all',
      'season',
      seasonId ?? 'all',
    ] as const,
};
