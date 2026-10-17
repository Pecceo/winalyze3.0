import {
  buildCompetitionScopeCacheKey,
  buildTeamCompetitionScope,
  getTeamSeasonOptions,
  matchesCompetitionScope,
  normalizeCompetitionPairs,
  resolveTeamSeasonKey,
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
      pairs: [{ leagueId: 1, seasonId: 100 }],
      cacheKey: 'all:1:100',
    });
  });

  it('orders season options chronologically even when current season is not the latest', () => {
    const seasons = getTeamSeasonOptions({
      selectedCompetitionId: null,
      options: [
        {
          leagueId: 384,
          leagueName: 'Serie A',
          seasonId: 25533,
          seasonName: '2025/2026',
          startingAt: '2025-08-23',
          endingAt: '2026-05-24',
          isCurrentSeason: true,
        },
        {
          leagueId: 384,
          leagueName: 'Serie A',
          seasonId: 27895,
          seasonName: '2026/2027',
          startingAt: '2026-08-23',
          endingAt: '2027-05-30',
          isCurrentSeason: false,
        },
        {
          leagueId: 384,
          leagueName: 'Serie A',
          seasonId: 23746,
          seasonName: '2024/2025',
          startingAt: '2024-08-17',
          endingAt: '2025-05-25',
          isCurrentSeason: false,
        },
      ],
    });

    expect(seasons.map((season) => season.label)).toEqual(['2026/2027', '2025/2026', '2024/2025']);

    const options = seasons.map((season) => ({
      leagueId: season.seasonId ?? 0,
      leagueName: 'Season',
      seasonId: season.seasonId,
      seasonName: season.label,
      startingAt: season.startingAt,
      endingAt: season.endingAt,
      isCurrentSeason: season.isCurrentSeason,
    }));

    expect(resolveTeamSeasonKey({ options, selectedCompetitionId: null })).toBe('name:2026/2027');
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
