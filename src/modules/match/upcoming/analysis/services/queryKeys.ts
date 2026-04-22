// File: src/modules/match/upcoming/analysis/services/queryKeys.ts

export const analysisFixturesKey = (
  leagueId: string,
  homeTeamId: string,
  awayTeamId: string,
  page = 1,
) =>
  [
    'match',
    'upcoming',
    'analysis',
    'fixtures',
    leagueId,
    homeTeamId,
    awayTeamId,
    { page },
  ] as const;
