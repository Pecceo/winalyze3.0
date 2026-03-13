// File: src/modules/team/matches/services/queryKeys.ts
// Descrizione: Chiavi TanStack Query per il modulo Team Matches.

export const queryKeys = {
  matches: (teamId: string, scopeKey: string) => ['team', 'matches', 'all', teamId, scopeKey],
};
