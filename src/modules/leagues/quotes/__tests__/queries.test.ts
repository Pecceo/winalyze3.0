import { track } from '@/core/analytics';
import type { SupabaseClientType } from '@/core/supabase';

import {
  getUpcomingMatchesForNextRound,
  getTeamsByLeague,
  getPlayersByTeam,
  getMockBookmakers,
} from '../services/queries';
import { BookmakersListSchema } from '../services/schemas';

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

const trackMock = track as jest.MockedFunction<typeof track>;

type QueryResult<T> = { data: T; error: null } | { data: null; error: Error };

type ChainableQuery<T> = {
  select: jest.MockedFunction<(query: string) => ChainableQuery<T>>;
  eq: jest.MockedFunction<(field: string, value: unknown) => ChainableQuery<T>>;
  order: jest.MockedFunction<(field: string, opts?: unknown) => Promise<QueryResult<T>>>;
};

function createQuery<T>(result: QueryResult<T>): ChainableQuery<T> {
  const query: ChainableQuery<T> = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockResolvedValue(result),
  } as unknown as ChainableQuery<T>;
  return query;
}

describe('services/queries', () => {
  beforeEach(() => {
    trackMock.mockClear();
  });

  describe('getUpcomingMatchesForNextRound', () => {
    it('throws and tracks when leagueId is invalid', async () => {
      await expect(getUpcomingMatchesForNextRound('abc', {} as unknown as SupabaseClientType)).rejects.toThrow(
        'Invalid leagueId: expected numeric',
      );
      expect(trackMock).toHaveBeenCalledWith('Leagues.Quotes.Input.InvalidId', {
        scope: 'leagues.quotes',
        kind: 'leagueId',
        raw: 'abc',
      });
    });
    
      it('throws when supabase rounds query fails', async () => {
        const roundsQuery: ChainableQuery<{ round: string }[]> = {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockResolvedValue({ data: null, error: new Error('rounds-error') }),
        } as ChainableQuery<{ round: string }[]>;
      
        const client = {
          from: jest.fn().mockReturnValue(roundsQuery),
        } as unknown as SupabaseClientType;
      
        await expect(getUpcomingMatchesForNextRound('1', client)).rejects.toThrow('rounds-error');
        expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Fetch.Error')).toBe(true);
      });

    it('returns empty array when there is no upcoming round', async () => {
      const query = createQuery<{ round: string }[]>({ data: [], error: null });
      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

    const result = await getUpcomingMatchesForNextRound('1', client);
    expect(result).toEqual([]);
    expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Fetch.Empty')).toBe(true);
    });

    it('returns validated fixtures when both queries succeed', async () => {
      let mode: 'rounds' | 'fixtures' = 'rounds';
      const roundsResult: QueryResult<Array<{ round: string }>> = { data: [{ round: '5' }], error: null };
      const fixturesResult: QueryResult<
        Array<{
          id: string;
          league_id: string;
          date: string;
          round: string;
          status: string;
          home_team: { id: string; name: string; logo: null };
          away_team: { id: string; name: string; logo: null };
        }>
      > = {
        data: [
          {
            id: '10',
            league_id: '1',
            date: '2024-01-01T00:00:00Z',
            round: '5',
            status: 'DA GIOCARE',
            home_team: { id: 'a', name: 'Home', logo: null },
            away_team: { id: 'b', name: 'Away', logo: null },
          },
        ],
        error: null,
      };

      const query: ChainableQuery<Array<Record<string, unknown>>> = {
        select: jest.fn().mockImplementation((sel: string) => {
          mode = sel.includes('round') ? 'rounds' : 'fixtures';
          return query;
        }),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockImplementation(() => Promise.resolve(mode === 'rounds' ? roundsResult : fixturesResult)),
      } as ChainableQuery<Array<Record<string, unknown>>>;

      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);
      expect(result).toHaveLength(1);
      expect(result[0]!.round).toBe('5');
      expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Fetch.Success')).toBe(true);
    });

    it('throws when fixtures query fails', async () => {
      let mode: 'rounds' | 'fixtures' = 'rounds';
      const roundsResult: QueryResult<Array<{ round: string }>> = { data: [{ round: '5' }], error: null };
      const fixturesResult: QueryResult<Array<Record<string, unknown>>> = {
        data: null,
        error: new Error('fixtures-error'),
      };

      const query: ChainableQuery<Array<Record<string, unknown>>> = {
        select: jest.fn().mockImplementation((sel: string) => {
          mode = sel.includes('round') ? 'rounds' : 'fixtures';
          return query;
        }),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockImplementation(() => Promise.resolve(mode === 'rounds' ? roundsResult : fixturesResult)),
      } as ChainableQuery<Array<Record<string, unknown>>>;

      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      await expect(getUpcomingMatchesForNextRound('1', client)).rejects.toThrow('fixtures-error');
      expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Fetch.Error')).toBe(true);
    });

    it('throws when fixtures validation fails', async () => {
      let mode: 'rounds' | 'fixtures' = 'rounds';
      const roundsResult: QueryResult<Array<{ round: string }>> = { data: [{ round: '5' }], error: null };
      const fixturesResult: QueryResult<Array<Record<string, unknown>>> = {
        data: [{ id: null, round: '5' }],
        error: null,
      };

      const query: ChainableQuery<Array<Record<string, unknown>>> = {
        select: jest.fn().mockImplementation((sel: string) => {
          mode = sel.includes('round') ? 'rounds' : 'fixtures';
          return query;
        }),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockImplementation(() => Promise.resolve(mode === 'rounds' ? roundsResult : fixturesResult)),
      } as ChainableQuery<Array<Record<string, unknown>>>;

      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      await expect(getUpcomingMatchesForNextRound('1', client)).rejects.toThrow(
        'Invalid fixtures data for upcoming matches',
      );
    });

    it('returns empty when round exists but fixtures list is empty', async () => {
      let mode: 'rounds' | 'fixtures' = 'rounds';
      const roundsResult: QueryResult<Array<{ round: string }>> = { data: [{ round: '5' }], error: null };
      const fixturesResult: QueryResult<Array<Record<string, unknown>>> = { data: [], error: null };

      const query: ChainableQuery<Array<Record<string, unknown>>> = {
        select: jest.fn().mockImplementation((sel: string) => {
          mode = sel.includes('round') ? 'rounds' : 'fixtures';
          return query;
        }),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockImplementation(() => Promise.resolve(mode === 'rounds' ? roundsResult : fixturesResult)),
      } as ChainableQuery<Array<Record<string, unknown>>>;

      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      const result = await getUpcomingMatchesForNextRound('1', client);
      expect(result).toEqual([]);
      expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Fetch.Empty')).toBe(true);
    });
  });

  describe('getTeamsByLeague', () => {
    it('throws when supabase client is missing', async () => {
      await expect(getTeamsByLeague('1')).rejects.toThrow('Supabase client non inizializzato');
    });

    it('returns parsed teams on success', async () => {
      const query = createQuery({ data: [{ id: '1', name: 'Team', logo: null }], error: null });
      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      const result = await getTeamsByLeague('1', client);
      expect(result).toEqual([{ id: '1', name: 'Team', logo: null }]);
    });

    it('propagates supabase error', async () => {
      const query = createQuery({ data: null, error: new Error('teams-error') });
      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      await expect(getTeamsByLeague('1', client)).rejects.toThrow('teams-error');
      expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Fetch.Error')).toBe(true);
    });

    it('throws on invalid payload', async () => {
      const query = createQuery<{ id: string; name: unknown }[]>({ data: [{ id: '1', name: 123 }], error: null });
      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      await expect(getTeamsByLeague('1', client)).rejects.toThrow('Invalid teams data');
    });
  });

  describe('getPlayersByTeam', () => {
    it('throws and tracks when teamId is invalid', async () => {
      await expect(getPlayersByTeam('abc', {} as unknown as SupabaseClientType)).rejects.toThrow(
        'Invalid teamId: expected numeric',
      );
      expect(trackMock).toHaveBeenCalledWith('Leagues.Quotes.Input.InvalidId', {
        scope: 'leagues.quotes',
        kind: 'teamId',
        raw: 'abc',
      });
    });

    it('throws on invalid players payload', async () => {
      const query = createQuery<Array<Record<string, unknown>>>({ data: [{ id: '1', display_name: null }], error: null });
      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      await expect(getPlayersByTeam('1', client)).rejects.toThrow('Invalid players data');
    });

    it('returns parsed players on success', async () => {
      const query = createQuery({
        data: [
          {
            id: '1',
            display_name: 'Player',
            position_id: '10',
            position: { name: 'FW' },
          },
        ],
        error: null,
      });
      const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      const result = await getPlayersByTeam('1', client);
      expect(result).toEqual([
        {
          id: '1',
          display_name: 'Player',
          position_id: '10',
          position: { name: 'FW' },
        },
      ]);
    });

    it('propagates supabase error', async () => {
      const query = createQuery({ data: null, error: new Error('boom') });
  const client = { from: jest.fn().mockReturnValue(query) } as unknown as SupabaseClientType;

      await expect(getPlayersByTeam('1', client)).rejects.toThrow('boom');
    });
  });

  describe('getMockBookmakers', () => {
    it('returns mocked bookmakers and tracks success', async () => {
      const result = await getMockBookmakers('Partita');
      expect(result.length).toBeGreaterThan(0);
  expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Bookmakers.Fetch.Success')).toBe(true);
    });

    it('supports Squadra and Giocatore categories', async () => {
      const squadResult = await getMockBookmakers('Squadra');
      const playerResult = await getMockBookmakers('Giocatore');

      expect(squadResult.every((b) => b.odds.Under && b.odds.Over)).toBe(true);
      expect(playerResult.every((b) => b.odds.Under && b.odds.Over)).toBe(true);
    });

    it('returns empty array when parsing fails', async () => {
      const spy = jest.spyOn(BookmakersListSchema, 'parse').mockImplementationOnce(() => {
        throw new Error('bad-mock');
      });

      const result = await getMockBookmakers('Partita');
      expect(result).toEqual([]);
  expect(trackMock.mock.calls.some((call) => call[0] === 'Leagues.Quotes.Bookmakers.Fetch.Error')).toBe(true);

      spy.mockRestore();
    });
  });
});
