import type { SupabaseClientType } from '@/core/supabase';

import { getSuperpowers } from '../services/getSuperpowers';

jest.mock('@/app/player/utils', () => ({
  translatePosition: (value: string) => value,
}));

jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k }));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));
jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

describe('player/synopsis superpowers', () => {
  it('builds a message when player is top in league', async () => {
    const client = {
      from: (table: string) => {
        if (table === 'player_general_stats') {
          return {
            select: (cols: string) => {
              const hasBaseStats = cols.includes('total_goals') && cols.includes('league_id');
              const query: {
                _leagueIds: number[] | null;
                eq: (col: string, value: number | string) => typeof query;
                in: (col: string, values: Array<number | string>) => typeof query;
                not: () => typeof query;
                gt: () => typeof query;
                order: () => typeof query;
                limit: () => Promise<{ data: unknown; error: unknown }>;
                then: (
                  resolve: (value: { data: unknown; error: unknown }) => unknown,
                  reject?: (reason: unknown) => unknown,
                ) => unknown;
              } = {
                _leagueIds: null,
                eq: function (col: string, value: number | string) {
                  if (col === 'league_id') this._leagueIds = [Number(value)];
                  return this;
                },
                in: function (col: string, values: Array<number | string>) {
                  if (col === 'league_id') this._leagueIds = values.map((v) => Number(v));
                  return this;
                },
                not: function () {
                  return this;
                },
                gt: function () {
                  return this;
                },
                order: function () {
                  return this;
                },
                limit: async () => {
                  if (hasBaseStats) {
                    return {
                      data: [
                        {
                          player_id: 7,
                          league_id: 384,
                          season_id: 2024,
                          total_goals: 5,
                          total_assists: 0,
                          shots_total_avg: 0,
                          shots_on_target_avg: 0,
                          key_passes_avg: 0,
                          successful_dribbles_avg: 0,
                          fouls_avg: 0,
                          fouls_drawn_avg: 0,
                          tackles_avg: 0,
                        },
                      ],
                      error: null,
                    };
                  }
                  const isTop5 = (query._leagueIds?.length ?? 0) > 1;
                  return {
                    data: isTop5 ? [] : [{ player_id: 10 }, { player_id: 7 }, { player_id: 11 }],
                    error: null,
                  };
                },
                then: function (resolve, reject) {
                  return this.limit().then(resolve, reject);
                },
              };
              return query;
            },
          };
        }
        if (table === 'players') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { position_id: 9, position: { name: 'Attaccante' } },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'leagues') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { name: 'Serie A' }, error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: async () => ({ data: [], error: null }),
          }),
        };
      },
    };

    const res = await getSuperpowers(
      '7',
      { mode: 'single', pairs: [{ leagueId: 384, seasonId: 2024 }], cacheKey: 'single:384:2024' },
      undefined,
      client as unknown as SupabaseClientType,
    );
    expect(res.length).toBeGreaterThan(0);
    expect(res[0]).toMatch(/Serie A/i);
  });
});
