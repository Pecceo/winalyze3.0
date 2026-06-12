// File: src/modules/match/upcoming/analysis/services/queryKeys.ts

export const analysisFixturesKey = (
  leagueId: string,
  homeTeamId: string,
  awayTeamId: string,
  page = 1,
  leagueScope?: { homeLeagueId?: string; awayLeagueId?: string },
) =>
  [
    'match',
    'upcoming',
    'analysis',
    'fixtures',
    leagueId,
    leagueScope?.homeLeagueId ?? leagueId,
    leagueScope?.awayLeagueId ?? leagueId,
    homeTeamId,
    awayTeamId,
    { page },
  ] as const;
