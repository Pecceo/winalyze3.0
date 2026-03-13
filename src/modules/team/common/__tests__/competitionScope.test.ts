import {
  buildCompetitionScopeCacheKey,
  buildTeamCompetitionScope,
  matchesCompetitionScope,
  normalizeCompetitionPairs,
  type CompetitionPair,
} from '@/modules/team/common/competitionScope';

describe('competitionScope utils', () => {
  it('normalizes and deduplicates competition pairs', () => {
    const pairs: CompetitionPair[] = [
      { leagueId: 2, seasonId: 2024 },
      { leagueId: 2, seasonId: 2024 },
      { leagueId: 1, seasonId: 2023 },
      { leagueId: 1, seasonId: 2024 },
      { leagueId: 3 },
      { leagueId: 3 },
    ];

    expect(normalizeCompetitionPairs(pairs)).toEqual([
      { leagueId: 1, seasonId: 2023 },
      { leagueId: 1, seasonId: 2024 },
      { leagueId: 2, seasonId: 2024 },
      { leagueId: 3 },
    ]);
  });

  it('builds stable cache keys regardless of input order', () => {
    const a = buildCompetitionScopeCacheKey('all', [
      { leagueId: 2, seasonId: 2024 },
      { leagueId: 1, seasonId: 2024 },
    ]);
    const b = buildCompetitionScopeCacheKey('all', [
      { leagueId: 1, seasonId: 2024 },
      { leagueId: 2, seasonId: 2024 },
    ]);

    expect(a).toBe('all:1:2024|2:2024');
    expect(a).toBe(b);
  });

  it('builds single scope from selected competition', () => {
    const scope = buildTeamCompetitionScope({
      selectedCompetitionId: 2,
      options: [
        { leagueId: 1, leagueName: 'Serie A', seasonId: 100 },
        { leagueId: 2, leagueName: 'Coppa Italia', seasonId: 200 },
      ],
    });

    expect(scope).toEqual({
      mode: 'single',
      pairs: [{ leagueId: 2, seasonId: 200 }],
      cacheKey: 'single:2:200',
    });
  });

  it('falls back to all scope when selected competition is missing', () => {
    const scope = buildTeamCompetitionScope({
      selectedCompetitionId: 9,
      options: [{ leagueId: 1, leagueName: 'Serie A', seasonId: 100 }],
    });

    expect(scope).toEqual({
      mode: 'all',
      pairs: [{ leagueId: 1 }],
      cacheKey: 'all:1:any',
    });
  });

  it('matches rows against single and all scopes', () => {
    expect(
      matchesCompetitionScope(
        { league_id: 1, season_id: 2024 },
        { mode: 'single', pairs: [{ leagueId: 1, seasonId: 2024 }], cacheKey: 'single:1:2024' },
      ),
    ).toBe(true);
    expect(
      matchesCompetitionScope(
        { league_id: 1, season_id: 2023 },
        { mode: 'single', pairs: [{ leagueId: 1, seasonId: 2024 }], cacheKey: 'single:1:2024' },
      ),
    ).toBe(false);

    expect(
      matchesCompetitionScope(
        { league_id: 5, season_id: 2022 },
        {
          mode: 'all',
          pairs: [{ leagueId: 4, seasonId: 2021 }, { leagueId: 5 }],
          cacheKey: 'all:4:2021|5:any',
        },
      ),
    ).toBe(true);
    expect(
      matchesCompetitionScope(
        { league_id: 6, season_id: 2022 },
        {
          mode: 'all',
          pairs: [{ leagueId: 4, seasonId: 2021 }, { leagueId: 5 }],
          cacheKey: 'all:4:2021|5:any',
        },
      ),
    ).toBe(false);
  });
});
