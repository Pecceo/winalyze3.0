// File: src/modules/match/upcoming/analysis/services/queryKeys.ts

export const analysisFixturesKey = (homeTeamId: string, awayTeamId: string, page = 1) =>
  ['match', 'upcoming', 'analysis', 'fixtures', homeTeamId, awayTeamId, { page }] as const;
