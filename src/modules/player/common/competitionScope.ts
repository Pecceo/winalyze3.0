import {
  buildCompetitionScopeCacheKey,
  buildSeasonlessCompetitionScope,
  buildTeamCompetitionScope,
  filterRowsByCompetitionScopeWithFallback,
  getCompetitionLeagueIds,
  matchesCompetitionScope,
  normalizeCompetitionPairs,
  type CompetitionPair,
  type ScopeRowLike,
  type TeamCompetitionOption,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

export type PlayerCompetitionPair = CompetitionPair;
export type PlayerCompetitionOption = TeamCompetitionOption;
export type PlayerCompetitionScope = TeamCompetitionScope;
export type PlayerScopeRowLike = ScopeRowLike;

export const normalizePlayerCompetitionPairs = normalizeCompetitionPairs;
export const buildPlayerCompetitionScopeCacheKey = buildCompetitionScopeCacheKey;
export const getPlayerCompetitionLeagueIds = getCompetitionLeagueIds;
export const matchesPlayerCompetitionScope = matchesCompetitionScope;
export const buildSeasonlessPlayerCompetitionScope = buildSeasonlessCompetitionScope;
export const filterRowsByPlayerCompetitionScopeWithFallback =
  filterRowsByCompetitionScopeWithFallback;

export function buildPlayerCompetitionScope(params: {
  selectedCompetitionId: number | null;
  options: PlayerCompetitionOption[];
}): PlayerCompetitionScope {
  return buildTeamCompetitionScope(params);
}
