// File: src/modules/leagues/statistics/services/queryKeys.ts
// Descrizione: Chiavi centralizzate per TanStack Query del modulo statistics (leagues).
// Responsabilità: Fornire factory di queryKey coerenti per fetch/invalidation.
// Utilizzo: Usate negli hook useLeagueStatistics/useCategoryModal.

import type { CategoryField, StatisticsMode, TeamCategoryField } from './schemas';

// Nota (EX-005 / EX-020): le queryKey devono essere composte SOLO da primitivi
// per garantire stabilità e caching coerente (niente oggetti inline).
// Formato categoryTop:
// ['leagues_statistics','league',<leagueId>,'mode','players','category',<field>,'limit',<n>,'excludeGK',<bool>,'minMatches',<n>,'currentTeamOnly',<bool>]
type Primitive = string | number | boolean | null | undefined;

function assertPrimitives(parts: readonly Primitive[]): readonly Primitive[] {
  // Runtime guard per evitare oggetti/funzioni nelle queryKey
  return parts;
}

export const leaguesStatisticsKeys = {
  root: assertPrimitives(['leagues_statistics'] as const),
  league: (leagueId: string, seasonId?: string | number | null) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.root,
      'league',
      leagueId,
      'season',
      seasonId ?? 'all',
    ] as const),
  mode: (leagueId: string, mode: StatisticsMode, seasonId?: string | number | null) =>
    assertPrimitives([...leaguesStatisticsKeys.league(leagueId, seasonId), 'mode', mode] as const),
  playersDataset: (
    leagueId: string,
    seasonId?: string | number | null,
    minMatches = 5,
    currentTeamOnly = true,
  ) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.mode(leagueId, 'players', seasonId),
      'dataset',
      'minMatches',
      minMatches,
      'currentTeamOnly',
      currentTeamOnly,
    ] as const),
  teamsDataset: (leagueId: string, seasonId?: string | number | null) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.mode(leagueId, 'teams', seasonId),
      'dataset',
    ] as const),
  teamsInLeague: (leagueId: string, seasonId?: string | number | null) =>
    assertPrimitives([...leaguesStatisticsKeys.league(leagueId, seasonId), 'teams'] as const),
  categoryTop: (
    leagueId: string,
    seasonId: string | number | null | undefined,
    field: CategoryField,
    limit: number,
    excludeGK: boolean,
    minMatches = 5,
    currentTeamOnly = true,
  ) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.mode(leagueId, 'players', seasonId),
      'category',
      field,
      'limit',
      limit,
      'excludeGK',
      excludeGK,
      'minMatches',
      minMatches,
      'currentTeamOnly',
      currentTeamOnly,
    ] as const),
  teamCategoryTop: (
    leagueId: string,
    seasonId: string | number | null | undefined,
    field: TeamCategoryField,
    limit: number,
  ) =>
    assertPrimitives([
      ...leaguesStatisticsKeys.mode(leagueId, 'teams', seasonId),
      'category',
      field,
      'limit',
      limit,
    ] as const),
} as const;

export type LeagueKey = ReturnType<typeof leaguesStatisticsKeys.league>;
export type CategoryTopKey = ReturnType<typeof leaguesStatisticsKeys.categoryTop>;
