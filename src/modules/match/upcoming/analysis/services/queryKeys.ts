// File: src/modules/match/upcoming/analysis/services/queryKeys.ts

export const analysisFixturesKey = (
  leagueId: string,
  homeTeamId: string,
  awayTeamId: string,
  page = 1,
  leagueScope?: { homeLeagueId?: string; awayLeagueId?: string; seasonId?: string | number | null },
) =>
  [
    'match',
    'upcoming',
    'analysis',
    'fixtures',
    leagueId,
    leagueScope?.homeLeagueId ?? leagueId,
    leagueScope?.awayLeagueId ?? leagueId,
    leagueScope?.seasonId ?? 'season:unknown',
    homeTeamId,
    awayTeamId,
    { page },
  ] as const;

export const analysisLeagueAveragesKey = (leagueId: string, seasonId?: string | number | null) =>
  [
    'match',
    'upcoming',
    'analysis',
    'league-averages',
    leagueId,
    seasonId ?? 'season:unknown',
  ] as const;
