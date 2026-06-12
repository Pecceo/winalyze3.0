// File: src/modules/leagues/matchday/services/queryKeys.ts
// Descrizione: Factory centralizzata delle query keys TanStack Query per il modulo matchday.
// Responsabilità: Esporre chiavi stabili e coerenti per rounds, fixtures e round di default.
// Utilizzo: import { matchdayQueryKeys as QK } from '@/modules/leagues/matchday/services/queryKeys';

const DEFAULT_ROUND_SELECTION_VERSION = 'round-window-v2';

export const matchdayQueryKeys = {
  readModel: (
    leagueId: string,
    selectedRound: string | null | undefined,
    mode: 'classic' | 'domestic_cup' = 'classic',
  ) =>
    [
      'leagues',
      'matchday',
      leagueId,
      'read-model',
      DEFAULT_ROUND_SELECTION_VERSION,
      mode,
      selectedRound ?? 'default',
    ] as const,
  rounds: (leagueId: string, mode: 'classic' | 'domestic_cup' = 'classic') =>
    ['leagues', 'matchday', leagueId, 'rounds', mode] as const,
  fixtures: (leagueId: string, round: string, mode: 'classic' | 'domestic_cup' = 'classic') =>
    ['leagues', 'matchday', leagueId, 'fixtures', mode, round] as const,
  defaultRound: (leagueId: string, mode: 'classic' | 'domestic_cup' = 'classic') =>
    [
      'leagues',
      'matchday',
      leagueId,
      'default-round',
      DEFAULT_ROUND_SELECTION_VERSION,
      mode,
    ] as const,
};

export type MatchdayQueryKey = ReturnType<
  (typeof matchdayQueryKeys)[keyof typeof matchdayQueryKeys]
>;
