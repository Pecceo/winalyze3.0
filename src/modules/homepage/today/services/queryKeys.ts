// File: src/modules/homepage/today/services/queryKeys.ts
// Descrizione: Factory di query keys per TanStack Query del modulo Today.
// Responsabilità: Esporre chiavi stabili e PARAMETRICHE in base ai filtri.
// Utilizzo: import { matchesQueryKeys } from './queryKeys'; queryKey: matchesQueryKeys.list.today({ from, to })

// Import helper/utilità
// (nessuno)

export const matchesQueryKeys = {
  list: {
    all: ['matches', 'list'] as const,
    today: (p: { from: string; to: string; timeZone?: string; dayKey?: string; environment?: string }) => ['matches', 'list', 'today', p] as const,
  },
} as const;
