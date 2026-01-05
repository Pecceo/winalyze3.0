// File: src/modules/team/roster/services/queryKeys.ts
// Descrizione: Factory delle chiavi di query per TanStack Query (v5)
// Responsabilità: Centralizzare la generazione delle chiavi per caching/invalidation
// Utilizzo: import { rosterKeys } from './queryKeys'

export const rosterKeys = {
  all: ['team', 'roster'] as const,
  list: (teamId: string) => [...rosterKeys.all, 'list', teamId] as const,
  listByRole: (teamId: string, role?: string) =>
    [...rosterKeys.all, 'listByRole', teamId, role ?? 'ALL'] as const,
};
