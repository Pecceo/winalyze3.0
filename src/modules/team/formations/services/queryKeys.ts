// File: src/modules/team/formations/services/queryKeys.ts
// Descrizione: Factory di chiavi per TanStack Query.
// Responsabilità: Fornire chiavi stabili e leggibili per cache/query team formations.
// Utilizzo: queryKey: teamFormationsKeys.ideal(teamId)

export const teamFormationsKeys = {
  all: ['team', 'formations'] as const,
  ideal: (teamId: string | number, scopeKey: string) =>
    [...teamFormationsKeys.all, 'ideal', String(teamId), scopeKey] as const,
};
