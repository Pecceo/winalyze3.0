// File: src/modules/leagues/matchday/services/queryKeys.ts
// Descrizione: Factory centralizzata delle query keys TanStack Query per il modulo matchday.
// Responsabilità: Esporre chiavi stabili e coerenti per rounds, fixtures e round di default.
// Utilizzo: import { matchdayQueryKeys as QK } from '@/modules/leagues/matchday/services/queryKeys';

export const matchdayQueryKeys = {
  rounds: (leagueId: string) => ['leagues', 'matchday', leagueId, 'rounds'] as const,
  fixtures: (leagueId: string, round: string) =>
    ['leagues', 'matchday', leagueId, 'fixtures', round] as const,
  defaultRound: (leagueId: string) => ['leagues', 'matchday', leagueId, 'default-round'] as const,
};

export type MatchdayQueryKey = ReturnType<
  (typeof matchdayQueryKeys)[keyof typeof matchdayQueryKeys]
>;
