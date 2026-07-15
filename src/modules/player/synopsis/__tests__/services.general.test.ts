import type { SupabaseClientType } from '@/core/supabase';

import { getGeneralStats } from '../services/getGeneralStats';
import { getLineups } from '../services/getLineups';
import { getMatchRatings } from '../services/getMatchRatings';
import { getSeasonStats } from '../services/getSeasonStats';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

describe('player/synopsis services (general)', () => {
  it('getGeneralStats returns parsed row', async () => {
    const query: {
      in: jest.Mock;
      order: jest.Mock;
      then: (resolve: (value: { data: unknown; error: unknown }) => unknown) => unknown;
    } = {
      in: jest.fn(),
      order: jest.fn(),
      then: (resolve) => resolve({ data: [{ matches_played: 7 }], error: null }),
    };
    query.in.mockReturnValue(query);
    query.order.mockReturnValue(query);
    const client = {
      from: () => ({
        select: () => ({
          eq: () => query,
        }),
      }),
    };
    const res = await getGeneralStats(
      '1',
      undefined,
      undefined,
      client as unknown as SupabaseClientType,
    );
    expect(res?.matches_played).toBe(7);
  });

  it('getSeasonStats returns parsed row', async () => {
    const query: {
      in: jest.Mock;
      order: jest.Mock;
      then: (resolve: (value: { data: unknown; error: unknown }) => unknown) => unknown;
    } = {
      in: jest.fn(),
      order: jest.fn(),
      then: (resolve) =>
        resolve({
          data: [
            {
              matches_played: 10,
              total_goals: 2,
              total_assists: 1,
              total_yellow_cards: 0,
              total_red_cards: 0,
            },
          ],
          error: null,
        }),
    };
    query.in.mockReturnValue(query);
    query.order.mockReturnValue(query);
    const client = {
      from: () => ({
        select: () => ({
          eq: () => query,
        }),
      }),
    };
    const res = await getSeasonStats(
      '1',
      undefined,
      undefined,
      client as unknown as SupabaseClientType,
    );
    expect(res?.matches_played).toBe(10);
  });

  it('getLineups returns parsed rows', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: async () => ({
            data: [
              {
                fixture_id: 11,
                formation_field: '2:3',
                team_id: 99,
                type_id: 11,
                fixture: {
                  home_team_id: 99,
                  away_team_id: 10,
                  lineups_home: '433',
                  lineups_away: '352',
                },
              },
            ],
            error: null,
          }),
        }),
      }),
    };
    const res = await getLineups(
      '1',
      undefined,
      undefined,
      client as unknown as SupabaseClientType,
    );
    expect(res).toHaveLength(1);
    expect(res[0]?.fixture_id).toBe('11');
  });

  it('getLineups accepts rows without formation coordinates', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: async () => ({
            data: [
              {
                fixture_id: 12,
                formation_field: null,
                team_id: 99,
                type_id: 11,
                fixture: {
                  home_team_id: 99,
                  away_team_id: 10,
                  lineups_home: '433',
                  lineups_away: '352',
                },
              },
            ],
            error: null,
          }),
        }),
      }),
    };
    const res = await getLineups(
      '1',
      undefined,
      undefined,
      client as unknown as SupabaseClientType,
    );
    expect(res).toHaveLength(1);
    expect(res[0]?.formation_field).toBeNull();
  });

  it('getMatchRatings returns parsed rows', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            in: () => ({
              not: async () => ({
                data: [{ fixture_id: 77, rating: 6.4 }],
                error: null,
              }),
            }),
          }),
        }),
      }),
    };
    const res = await getMatchRatings(
      '9',
      ['77'],
      undefined,
      client as unknown as SupabaseClientType,
    );
    expect(res).toHaveLength(1);
    expect(res[0]?.rating).toBe(6.4);
  });
});
