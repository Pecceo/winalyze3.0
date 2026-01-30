import type { SupabaseClientType } from '@/core/supabase';

import { getTeamCoach } from '../services/getTeamCoach';

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

type QueryResult<T> = { data: T | null; error: unknown };

type QueryBuilder<T> = {
  select: jest.Mock;
  eq: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  abortSignal: jest.Mock;
  then: (resolve: (value: QueryResult<T>) => void, reject: (err: unknown) => void) => void;
};

const makeQuery = <T>(data: T, error: unknown = null): QueryBuilder<T> => {
  const query = {
    select: jest.fn(),
    eq: jest.fn(),
    order: jest.fn(),
    limit: jest.fn(),
    abortSignal: jest.fn(),
    then: (resolve: (value: QueryResult<T>) => void, reject: (err: unknown) => void) =>
      Promise.resolve({ data, error }).then(resolve, reject),
  } as QueryBuilder<T>;
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.abortSignal.mockReturnValue(query);
  return query;
};

const makeClient = <T>(data: T, error: unknown = null) =>
  ({ from: jest.fn(() => makeQuery<T>(data, error)) }) as unknown as SupabaseClientType;

describe('getTeamCoach', () => {
  it('returns null when supabase client is missing', async () => {
    const result = await getTeamCoach(
      '1',
      undefined,
      null as unknown as Parameters<typeof getTeamCoach>[2],
    );
    expect(result).toBeNull();
  });

  it('returns null for invalid team id', async () => {
    const result = await getTeamCoach('invalid', undefined, makeClient([]));
    expect(result).toBeNull();
  });

  it('resolves coach display name with priority', async () => {
    const data = [
      {
        coach: {
          id: 1,
          display_name: null,
          common_name: null,
          name: null,
          firstname: 'Carlo',
          lastname: 'Ancelotti',
        },
      },
    ];

    const result = await getTeamCoach(1, undefined, makeClient(data));
    expect(result).toBe('Carlo Ancelotti');
  });

  it('returns null when no coach row exists', async () => {
    const result = await getTeamCoach(1, undefined, makeClient([]));
    expect(result).toBeNull();
  });
});
