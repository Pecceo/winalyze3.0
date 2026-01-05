// File: src/modules/team/matches/services/queryKeys.ts
// Descrizione: Chiavi TanStack Query per il modulo Team Matches.

export const queryKeys = {
  matches: (teamId: string, leagueId?: number | null) => [
    'team',
    'matches',
    'all',
    teamId,
    leagueId ?? 'no-league',
  ],
};
