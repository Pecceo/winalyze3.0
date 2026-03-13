import {
  aggregateRowsByScope,
  filterRowsWithOptionalScope,
  isTotalStatKey,
} from '../services/competition';

describe('player synopsis competition aggregation', () => {
  it('aggregates avg metrics with matches_played weight and sums totals', () => {
    const aggregated = aggregateRowsByScope(
      [
        {
          player_id: 1,
          league_id: 10,
          season_id: 2024,
          matches_played: 10,
          rating_avg: 7,
          total_goals: 5,
        },
        {
          player_id: 1,
          league_id: 20,
          season_id: 2024,
          matches_played: 20,
          rating_avg: 8,
          total_goals: 8,
        },
      ],
      { mode: 'all', pairs: [{ leagueId: 10 }, { leagueId: 20 }], cacheKey: 'all:10:any|20:any' },
      { sumKey: isTotalStatKey },
    );

    expect(aggregated).toEqual(
      expect.objectContaining({
        rating_avg: (7 * 10 + 8 * 20) / 30,
        total_goals: 13,
      }),
    );
  });

  it('applies season fallback for single scope when strict season has no rows', () => {
    const scoped = filterRowsWithOptionalScope(
      [
        { league_id: 390, season_id: 2024, value: 1 },
        { league_id: 390, season_id: 2023, value: 2 },
      ],
      { mode: 'single', pairs: [{ leagueId: 390, seasonId: 2025 }], cacheKey: 'single:390:2025' },
    );

    expect(scoped.rows).toHaveLength(2);
    expect(scoped.usedSeasonFallback).toBe(true);
  });
});
