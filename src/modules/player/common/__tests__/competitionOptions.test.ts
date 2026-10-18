import { buildPlayerCompetitionOptions } from '@/modules/player/common/competitionOptions';
import {
  buildPlayerCompetitionScope,
  getPlayerSeasonOptions,
  resolvePlayerSeasonKey,
} from '@/modules/player/common/competitionScope';

describe('player competition options', () => {
  it('keeps every available season for each active competition', () => {
    const options = buildPlayerCompetitionOptions([
      {
        league_id: 10,
        season_id: 2023,
        league: { id: 10, name: 'Serie A', current_season_id: 2024, sub_type: 'domestic' },
        season: { id: 2023, name: '2022/2023', current: false },
      },
      {
        league_id: 10,
        season_id: 2024,
        league: { id: 10, name: 'Serie A', current_season_id: 2024, sub_type: 'domestic' },
        season: { id: 2024, name: '2023/2024', current: true },
      },
      {
        league_id: 20,
        season_id: 2024,
        league: { id: 20, name: 'Coppa Italia', current_season_id: 2024, sub_type: 'domestic_cup' },
        season: { id: 2024, name: '2023/2024', current: true },
      },
    ]);

    expect(options).toEqual([
      expect.objectContaining({ leagueId: 10, seasonId: 2024 }),
      expect.objectContaining({ leagueId: 10, seasonId: 2023 }),
      expect.objectContaining({ leagueId: 20, seasonId: 2024 }),
    ]);
  });

  it('orders options by domestic, domestic_cup, then alphabetic', () => {
    const options = buildPlayerCompetitionOptions([
      {
        league_id: 3,
        season_id: 2024,
        league: { id: 3, name: 'UEFA Cup', current_season_id: 2024, sub_type: 'continental' },
      },
      {
        league_id: 1,
        season_id: 2024,
        league: { id: 1, name: 'Serie A', current_season_id: 2024, sub_type: 'domestic' },
      },
      {
        league_id: 2,
        season_id: 2024,
        league: { id: 2, name: 'Coppa Italia', current_season_id: 2024, sub_type: 'domestic_cup' },
      },
    ]);

    expect(options.map((item) => item.leagueId)).toEqual([1, 2, 3]);
  });

  it('filters hidden leagues from competition options', () => {
    const options = buildPlayerCompetitionOptions([
      {
        league_id: 1371,
        season_id: 2024,
        league: {
          id: 1371,
          name: 'UEFA Europa League Play-offs',
          current_season_id: 2024,
          sub_type: 'continental',
        },
      },
      {
        league_id: 1,
        season_id: 2024,
        league: { id: 1, name: 'Serie A', current_season_id: 2024, sub_type: 'domestic' },
      },
    ]);

    expect(options).toEqual([expect.objectContaining({ leagueId: 1 })]);
  });

  it('builds player competition scope with stable cache key', () => {
    const scope = buildPlayerCompetitionScope({
      selectedCompetitionId: 2,
      options: [
        { leagueId: 1, leagueName: 'Serie A', seasonId: 2024 },
        { leagueId: 2, leagueName: 'Coppa Italia', seasonId: 2024 },
      ],
    });

    expect(scope).toEqual({
      mode: 'single',
      pairs: [{ leagueId: 2, seasonId: 2024 }],
      cacheKey: 'single:2:2024',
    });
  });

  it('builds all-competition scope from the selected season label', () => {
    const options = [
      {
        leagueId: 1,
        leagueName: 'Serie A',
        seasonId: 101,
        seasonName: '2024/2025',
        subType: 'domestic',
      },
      {
        leagueId: 1,
        leagueName: 'Serie A',
        seasonId: 99,
        seasonName: '2023/2024',
        subType: 'domestic',
      },
      {
        leagueId: 2,
        leagueName: 'Coppa Italia',
        seasonId: 201,
        seasonName: '2024/2025',
        subType: 'domestic_cup',
      },
    ];

    const seasons = getPlayerSeasonOptions({ options, selectedCompetitionId: null });
    expect(seasons.map((season) => season.label)).toEqual(['2024/2025', '2023/2024']);

    const scope = buildPlayerCompetitionScope({
      selectedCompetitionId: null,
      selectedSeasonKey: 'name:2024/2025',
      options,
    });

    expect(scope).toEqual({
      mode: 'all',
      pairs: [
        { leagueId: 1, seasonId: 101 },
        { leagueId: 2, seasonId: 201 },
      ],
      cacheKey: 'all:1:101|2:201',
    });
  });

  it('keeps seasons in descending chronological order without mutating input or selection', () => {
    const options = [
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2025, seasonName: '2025/26' },
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2027, seasonName: '2027/28' },
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2026, seasonName: '2026/27' },
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2024, seasonName: '2024/25' },
    ];
    const inputOrder = options.map((option) => option.seasonName);

    const seasons = getPlayerSeasonOptions({ options, selectedCompetitionId: null });

    expect(seasons.map((season) => season.label)).toEqual([
      '2027/28',
      '2026/27',
      '2025/26',
      '2024/25',
    ]);
    expect(options.map((option) => option.seasonName)).toEqual(inputOrder);
    expect(
      resolvePlayerSeasonKey({
        options,
        selectedCompetitionId: null,
        selectedSeasonKey: 'name:2025/26',
      }),
    ).toBe('name:2025/26');
  });

  it('leaves an already descending three-season input in the same display order', () => {
    const options = [
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2027, seasonName: '2027/28' },
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2026, seasonName: '2026/27' },
      { leagueId: 1, leagueName: 'Serie A', seasonId: 2025, seasonName: '2025/26' },
    ];

    expect(
      getPlayerSeasonOptions({ options, selectedCompetitionId: null }).map((item) => item.label),
    ).toEqual(['2027/28', '2026/27', '2025/26']);
  });
});
