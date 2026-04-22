import type { SupabaseClientType } from '@/core/supabase';

import {
  getMarketsForFixtureByCategory,
  getOddsForFixtureMarket,
  getUpcomingMatchesForNextRound,
} from '../services/queries';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => undefined,
}));

type QueryResult<T> = { data: T; error: null } | { data: null; error: Error };

function createQuery<T>(result: QueryResult<T>) {
  const query = {
    data: result.data,
    error: result.error,
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    range: jest.fn().mockResolvedValue(result),
    order: jest.fn().mockResolvedValue(result),
    limit: jest.fn().mockReturnThis(),
  };

  return query;
}

describe('quotes/services/queries', () => {
  describe('getUpcomingMatchesForNextRound', () => {
    it('throws on invalid leagueId', async () => {
      await expect(getUpcomingMatchesForNextRound('abc', {} as SupabaseClientType)).rejects.toThrow(
        'Invalid leagueId: expected numeric',
      );
    });

    it('returns non-final league fixtures sourced from premium_odds and sorted by date', async () => {
      const oddsRefsResult = createQuery({
        data: [{ fixture_id: 10 }, { fixture_id: 11 }, { fixture_id: 12 }],
        error: null,
      });

      const fixturesResult = createQuery({
        data: [
          {
            id: 10,
            league_id: 1,
            date: '2026-03-10T20:00:00.000Z',
            round: '25',
            status: 'FT',
            home_team: { id: 1, name: 'Home A', logo: null },
            away_team: { id: 2, name: 'Away A', logo: null },
          },
          {
            id: 12,
            league_id: 1,
            date: '2026-03-18T20:00:00.000Z',
            round: '26',
            status: 'DA GIOCARE',
            home_team: { id: 5, name: 'Home C', logo: null },
            away_team: { id: 6, name: 'Away C', logo: null },
          },
          {
            id: 11,
            league_id: 1,
            date: '2026-03-12T20:00:00.000Z',
            round: '25',
            status: 'NS',
            home_team: { id: 3, name: 'Home B', logo: null },
            away_team: { id: 4, name: 'Away B', logo: null },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'premium_odds') return oddsRefsResult;
          if (table === 'fixtures') return fixturesResult;
          throw new Error(`Unexpected table: ${table}`);
        }),
      } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);

      expect(result.map((f) => f.id)).toEqual(['11', '12']);
    });

    it('keeps current round remaining fixtures even if one match is already FT', async () => {
      const oddsRefsResult = createQuery({
        data: [{ fixture_id: 20 }, { fixture_id: 21 }, { fixture_id: 22 }],
        error: null,
      });

      const fixturesResult = createQuery({
        data: [
          {
            id: 20,
            league_id: 1,
            date: '2026-03-14T20:00:00.000Z',
            round: '27',
            status: 'FT',
            home_team: { id: 1, name: 'Home A', logo: null },
            away_team: { id: 2, name: 'Away A', logo: null },
          },
          {
            id: 21,
            league_id: 1,
            date: '2026-03-15T20:00:00.000Z',
            round: '27',
            status: 'DA GIOCARE',
            home_team: { id: 3, name: 'Home B', logo: null },
            away_team: { id: 4, name: 'Away B', logo: null },
          },
          {
            id: 22,
            league_id: 1,
            date: '2026-03-16T20:00:00.000Z',
            round: '27',
            status: 'DA GIOCARE',
            home_team: { id: 5, name: 'Home C', logo: null },
            away_team: { id: 6, name: 'Away C', logo: null },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'premium_odds') return oddsRefsResult;
          if (table === 'fixtures') return fixturesResult;
          throw new Error(`Unexpected table: ${table}`);
        }),
      } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);

      expect(result.map((f) => f.id)).toEqual(['21', '22']);
    });

    it('accepts nullable fixture round and status payloads', async () => {
      const oddsRefsResult = createQuery({
        data: [{ fixture_id: 30 }],
        error: null,
      });

      const fixturesResult = createQuery({
        data: [
          {
            id: 30,
            league_id: 1,
            date: '2026-03-10T20:00:00.000Z',
            round: null,
            status: null,
            home_team: { id: 1, name: 'Home A', logo: null },
            away_team: { id: 2, name: 'Away A', logo: null },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'premium_odds') return oddsRefsResult;
          if (table === 'fixtures') return fixturesResult;
          throw new Error(`Unexpected table: ${table}`);
        }),
      } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);

      expect(result).toHaveLength(1);
      expect(result[0]?.round).toBe('');
      expect(result[0]?.status).toBe('NS');
    });

    it('returns empty when premium_odds has no fixture refs', async () => {
      const oddsRefsResult = createQuery({ data: [], error: null });
      const fixturesResult = createQuery({
        data: [
          {
            id: 10,
            league_id: 1,
            date: '2026-03-10T20:00:00.000Z',
            round: '25',
            status: 'DA GIOCARE',
            home_team: { id: 1, name: 'Home A', logo: null },
            away_team: { id: 2, name: 'Away A', logo: null },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'fixtures') return fixturesResult;
          if (table === 'premium_odds') return oddsRefsResult;
          throw new Error(`Unexpected table: ${table}`);
        }),
      } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);
      expect(result).toEqual([]);
    });

    it('returns empty when no fixtures from odds belong to league', async () => {
      const oddsRefsResult = createQuery({
        data: [{ fixture_id: 10 }, { fixture_id: 11 }],
        error: null,
      });

      const fixturesResult = createQuery({ data: [], error: null });

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'premium_odds') return oddsRefsResult;
          if (table === 'fixtures') return fixturesResult;
          throw new Error(`Unexpected table: ${table}`);
        }),
      } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);
      expect(result).toEqual([]);
    });

    it('returns empty when all fixtures are final', async () => {
      const oddsRefsResult = createQuery({
        data: [{ fixture_id: 10 }],
        error: null,
      });

      const fixturesResult = createQuery({
        data: [
          {
            id: 10,
            league_id: 1,
            date: '2026-03-10T20:00:00.000Z',
            round: '25',
            status: 'FT',
            home_team: { id: 1, name: 'Home A', logo: null },
            away_team: { id: 2, name: 'Away A', logo: null },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'premium_odds') return oddsRefsResult;
          if (table === 'fixtures') return fixturesResult;
          throw new Error(`Unexpected table: ${table}`);
        }),
      } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);
      expect(result).toEqual([]);
    });

    it('queries premium_odds after fixtures are resolved', async () => {
      const oddsRefsResult = createQuery({
        data: [{ fixture_id: 99 }],
        error: null,
      });
      const fixturesResult = createQuery({
        data: [
          {
            id: 99,
            league_id: 1,
            date: '2026-03-10T20:00:00.000Z',
            round: '25',
            status: 'DA GIOCARE',
            home_team: { id: 1, name: 'Home A', logo: null },
            away_team: { id: 2, name: 'Away A', logo: null },
          },
        ],
        error: null,
      });

      const from = jest.fn((table: string) => {
        if (table === 'premium_odds') return oddsRefsResult;
        if (table === 'fixtures') return fixturesResult;
        throw new Error(`Unexpected table: ${table}`);
      });

      const client = { from } as unknown as SupabaseClientType;
      await getUpcomingMatchesForNextRound('1', client);
      expect(from).toHaveBeenNthCalledWith(1, 'fixtures');
      expect(from).toHaveBeenNthCalledWith(2, 'premium_odds');
    });
  });

  describe('getMarketsForFixtureByCategory', () => {
    it('throws on invalid fixtureId', async () => {
      await expect(
        getMarketsForFixtureByCategory('foo', 'Partita', {} as SupabaseClientType),
      ).rejects.toThrow('Invalid fixtureId: expected numeric');
    });

    it('returns unique markets sorted by name', async () => {
      const marketsResult = createQuery({
        data: [
          {
            market_id: 3,
            stopped: false,
            market: { id: 3, name: 'Over/Under 2.5', developer_name: 'ou_25' },
          },
          {
            market_id: 2,
            stopped: false,
            market: { id: 2, name: '1X2', developer_name: 'one_x_two' },
          },
          {
            market_id: 2,
            stopped: false,
            market: { id: 2, name: '1X2', developer_name: 'one_x_two' },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn(() => marketsResult),
      } as unknown as SupabaseClientType;

      const result = await getMarketsForFixtureByCategory('10', 'Partita', client);

      expect(result).toEqual([
        { id: '2', name: '1X2', developer_name: 'one_x_two' },
        { id: '3', name: 'Over/Under 2.5', developer_name: 'ou_25' },
      ]);
    });
  });

  describe('getOddsForFixtureMarket', () => {
    it('throws on invalid ids', async () => {
      await expect(getOddsForFixtureMarket('foo', '10', {} as SupabaseClientType)).rejects.toThrow(
        'Invalid fixtureId: expected numeric',
      );
      await expect(getOddsForFixtureMarket('10', 'bar', {} as SupabaseClientType)).rejects.toThrow(
        'Invalid marketId: expected numeric',
      );
    });

    it('maps rows and sorts by value desc with tie-breakers', async () => {
      const oddsResult = createQuery({
        data: [
          {
            id: 1,
            fixture_id: 10,
            market_id: 2,
            bookmaker_id: 1,
            value: 2.2,
            dp3: null,
            total: 2.5,
            handicap: null,
            label: 'Home',
            name: '1',
            sort_order: 1,
            probability: '0.47',
            stopped: false,
            bookmaker: { id: 1, name: 'Book B' },
          },
          {
            id: 2,
            fixture_id: 10,
            market_id: 2,
            bookmaker_id: 2,
            value: 2.2,
            dp3: null,
            total: null,
            handicap: null,
            label: 'Home',
            name: '1',
            sort_order: 1,
            probability: '51.2',
            stopped: false,
            bookmaker: { id: 2, name: 'Book A' },
          },
          {
            id: 3,
            fixture_id: 10,
            market_id: 2,
            bookmaker_id: 3,
            value: 1.95,
            dp3: null,
            total: null,
            handicap: 0,
            label: 'Draw',
            name: 'X',
            sort_order: 2,
            probability: null,
            stopped: false,
            bookmaker: { id: 3, name: 'Book C' },
          },
          {
            id: 4,
            fixture_id: 10,
            market_id: 2,
            bookmaker_id: 2,
            value: 2.2,
            dp3: null,
            total: null,
            handicap: null,
            label: 'Home',
            name: '1',
            sort_order: 1,
            probability: '51.2',
            stopped: false,
            bookmaker: { id: 2, name: 'Book A' },
          },
          {
            id: 5,
            fixture_id: 10,
            market_id: 2,
            bookmaker_id: 2,
            value: 1.5,
            dp3: null,
            total: null,
            handicap: null,
            label: 'Away',
            name: '2',
            sort_order: 0,
            probability: '14',
            stopped: false,
            bookmaker: { id: 2, name: 'Book A' },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn(() => oddsResult),
      } as unknown as SupabaseClientType;

      const result = await getOddsForFixtureMarket('10', '2', client);

      expect(result.map((r) => r.id)).toEqual(['2', '1', '3', '5']);
      expect(result[0]).toMatchObject({
        bookmaker_name: 'Book A',
        value: 2.2,
        sort_order: 2,
        probability: 51.2,
      });
      expect(result[1]?.line).toBe(2.5);
      expect(result[1]?.probability).toBe(47);
      expect(result[2]?.line).toBe(0);
      expect(result.find((r) => r.id === '4')).toBeUndefined();
      expect(result.find((r) => r.id === '5')?.sort_order).toBe(1);
    });

    it('drops rows without valid odd value', async () => {
      const oddsResult = createQuery({
        data: [
          {
            id: 1,
            fixture_id: 10,
            market_id: 2,
            bookmaker_id: 1,
            value: null,
            dp3: null,
            total: null,
            handicap: null,
            label: 'Home',
            name: '1',
            stopped: false,
            bookmaker: { id: 1, name: 'Book B' },
          },
        ],
        error: null,
      });

      const client = {
        from: jest.fn(() => oddsResult),
      } as unknown as SupabaseClientType;

      const result = await getOddsForFixtureMarket('10', '2', client);
      expect(result).toEqual([]);
    });
  });
});
