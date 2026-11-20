// File: src/modules/leagues/matchday/services/queryKeys.ts
// Descrizione: Factory centralizzata delle query keys TanStack Query per il modulo matchday.
// Responsabilità: Esporre chiavi stabili e coerenti per rounds, fixtures e round di default.
// Utilizzo: import { matchdayQueryKeys as QK } from '@/modules/leagues/matchday/services/queryKeys';

const DEFAULT_ROUND_SELECTION_VERSION = 'canonical-stage-round-v3';

function seasonKey(seasonId?: string | number | null): string {
  return seasonId === null || seasonId === undefined || seasonId === '' ? 'all' : String(seasonId);
}

export const matchdayQueryKeys = {
  readModel: (
    leagueId: string,
    selectedRound: string | null | undefined,
    mode: 'classic' | 'domestic_cup' = 'classic',
    seasonId?: string | number | null,
  ) =>
    [
      'leagues',
      'matchday',
      leagueId,
      'read-model',
      DEFAULT_ROUND_SELECTION_VERSION,
      seasonKey(seasonId),
      mode,
      selectedRound ?? 'default',
    ] as const,
  rounds: (
    leagueId: string,
    mode: 'classic' | 'domestic_cup' = 'classic',
    seasonId?: string | number | null,
  ) => ['leagues', 'matchday', leagueId, 'rounds', seasonKey(seasonId), mode] as const,
  fixtures: (
    leagueId: string,
    round: string,
    mode: 'classic' | 'domestic_cup' = 'classic',
    seasonId?: string | number | null,
  ) => ['leagues', 'matchday', leagueId, 'fixtures', seasonKey(seasonId), mode, round] as const,
  defaultRound: (
    leagueId: string,
    mode: 'classic' | 'domestic_cup' = 'classic',
    seasonId?: string | number | null,
  ) =>
    [
      'leagues',
      'matchday',
      leagueId,
      'default-round',
      DEFAULT_ROUND_SELECTION_VERSION,
      seasonKey(seasonId),
      mode,
    ] as const,
  scheduleIndex: (leagueId: string, seasonId: string | number) =>
    ['leagues', 'matchday', leagueId, 'schedule-index', seasonKey(seasonId)] as const,
  recoveryFixtures: (leagueId: string, seasonId: string | number, fixtureIds: string[]) =>
    ['leagues', 'matchday', leagueId, 'recovery-fixtures', seasonKey(seasonId), [...fixtureIds].sort()] as const,
};

export type MatchdayQueryKey = ReturnType<
  (typeof matchdayQueryKeys)[keyof typeof matchdayQueryKeys]
>;
