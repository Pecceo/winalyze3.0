const scopeKey = (value: string | number | null | undefined) =>
  value === undefined || value === null || value === '' ? '∅' : String(value);

export const standingsKeys = {
  all: ['leagues', 'standings'] as const,
  league: (leagueId: string, seasonId?: string | number | null) =>
    [...standingsKeys.all, 'league', scopeKey(leagueId), scopeKey(seasonId)] as const,
  fixtureStats: (leagueId: string, seasonId?: string | number | null, stageId?: string | null) =>
    [
      ...standingsKeys.all,
      'fixtures',
      scopeKey(leagueId),
      scopeKey(seasonId),
      scopeKey(stageId),
    ] as const,
  view: (
    leagueId: string,
    seasonId: string | number | null | undefined,
    stageId: string | null,
    groupId: string | null,
    view: string,
  ) =>
    [
      ...standingsKeys.all,
      'view',
      scopeKey(leagueId),
      scopeKey(seasonId),
      scopeKey(stageId),
      scopeKey(groupId),
      view,
    ] as const,
};
