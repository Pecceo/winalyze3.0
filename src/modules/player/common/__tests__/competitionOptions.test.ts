import { buildPlayerCompetitionOptions } from '@/modules/player/common/competitionOptions';
import { buildPlayerCompetitionScope } from '@/modules/player/common/competitionScope';

describe('player competition options', () => {
  it('deduplicates by active competition preferring current season', () => {
    const options = buildPlayerCompetitionOptions([
      {
        league_id: 10,
        season_id: 2023,
        league: { id: 10, name: 'Serie A', current_season_id: 2024, sub_type: 'domestic' },
      },
      {
        league_id: 10,
        season_id: 2024,
        league: { id: 10, name: 'Serie A', current_season_id: 2024, sub_type: 'domestic' },
      },
      {
        league_id: 20,
        season_id: 2024,
        league: { id: 20, name: 'Coppa Italia', current_season_id: 2024, sub_type: 'domestic_cup' },
      },
    ]);

    expect(options).toEqual([
      expect.objectContaining({ leagueId: 10, seasonId: 2024 }),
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
});
