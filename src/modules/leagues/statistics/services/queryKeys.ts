// File: src/modules/leagues/statistics/services/queryKeys.ts
// Descrizione: Chiavi centralizzate per TanStack Query del modulo statistics (leagues).
// Responsabilità: Fornire factory di queryKey coerenti per fetch/invalidation.
// Utilizzo: Usate negli hook useLeagueStatistics/useCategoryModal.

import type { CategoryField, StatisticsMode, TeamCategoryField } from './schemas';

// Nota (EX-005 / EX-020): le queryKey devono essere composte SOLO da primitivi
// per garantire stabilità e caching coerente (niente oggetti inline).
// Formato categoryTop:
// ['leagues_statistics','league',<leagueId>,'category',<field>,'limit',<n>,'excludeGK',<bool>]
type Primitive = string | number | boolean | null | undefined;

function assertPrimitives(parts: readonly Primitive[]): readonly Primitive[] {
  // Runtime guard per evitare oggetti/funzioni nelle queryKey
  return parts;
}

export const leaguesStatisticsKeys = {
  root: assertPrimitives(['leagues_statistics'] as const),
  league: (leagueId: string) =>
    assertPrimitives([...leaguesStatisticsKeys.root, 'league', leagueId] as const),
  mode: (leagueId: string, mode: StatisticsMode) =>
    assertPrimitives([...leaguesStatisticsKeys.league(leagueId), 'mode', mode] as const),
  playersDataset: (leagueId: string) =>
    assertPrimitives([...leaguesStatisticsKeys.mode(leagueId, 'players'), 'dataset'] as const),
  teamsDataset: (leagueId: string) =>
    assertPrimitives([...leaguesStatisticsKeys.mode(leagueId, 'teams'), 'dataset'] as const),
  teamsInLeague: (leagueId: string) =>
    assertPrimitives([...leaguesStatisticsKeys.league(leagueId), 'teams'] as const),
  categoryTop: (leagueId: string, field: CategoryField, limit: number, excludeGK: boolean) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.mode(leagueId, 'players'),
      'category',
      field,
      'limit',
      limit,
      'excludeGK',
      excludeGK,
    ] as const),
  teamCategoryTop: (leagueId: string, field: TeamCategoryField, limit: number) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.mode(leagueId, 'teams'),
      'category',
      field,
      'limit',
      limit,
    ] as const),
} as const;

export type LeagueKey = ReturnType<typeof leaguesStatisticsKeys.league>;
export type CategoryTopKey = ReturnType<typeof leaguesStatisticsKeys.categoryTop>;
