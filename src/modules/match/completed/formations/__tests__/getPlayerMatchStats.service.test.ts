import type { SupabaseClientType } from '@/core/supabase';

import { getPlayerMatchStats } from '../services/getPlayerMatchStats';

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

type QueryResult<T> = { data: T | null; error: unknown };

type QueryBuilder<T> = {
  select: jest.Mock;
  eq: jest.Mock;
  abortSignal: jest.Mock;
  then: (resolve: (value: QueryResult<T>) => void, reject: (err: unknown) => void) => void;
};

const makeQuery = <T>(data: T, error: unknown = null): QueryBuilder<T> => {
  const query = {
    select: jest.fn(),
    eq: jest.fn(),
    abortSignal: jest.fn(),
    then: (resolve: (value: QueryResult<T>) => void, reject: (err: unknown) => void) =>
      Promise.resolve({ data, error }).then(resolve, reject),
  } as QueryBuilder<T>;
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.abortSignal.mockReturnValue(query);
  return query;
};

const makeClient = <T>(data: T, error: unknown = null) =>
  ({ from: jest.fn(() => makeQuery<T>(data, error)) }) as unknown as SupabaseClientType;

describe('getPlayerMatchStats', () => {
  it('returns empty array when supabase client is missing', async () => {
    const result = await getPlayerMatchStats(
      1,
      undefined,
      undefined,
      null as unknown as Parameters<typeof getPlayerMatchStats>[3],
    );
    expect(result).toEqual([]);
  });

  it('returns empty array for invalid fixture id', async () => {
    const result = await getPlayerMatchStats('invalid', undefined, undefined, makeClient([]));
    expect(result).toEqual([]);
  });

  it('returns empty array for invalid player id', async () => {
    const result = await getPlayerMatchStats(1, 'invalid', undefined, makeClient([]));
    expect(result).toEqual([]);
  });

  it('returns parsed rows on success', async () => {
    const data = [{ fixture_id: 1, player_id: 10, minutes_played: 90, rating: 7.2 }];
    const result = await getPlayerMatchStats(1, 10, undefined, makeClient(data));
    expect(result).toEqual(data);
  });

  it('returns empty array when supabase responds with error', async () => {
    const result = await getPlayerMatchStats(1, 10, undefined, makeClient([], 'boom'));
    expect(result).toEqual([]);
  });

  it('returns empty array on zod validation failure', async () => {
    const result = await getPlayerMatchStats(1, 10, undefined, makeClient([{ invalid: true }]));
    expect(result).toEqual([]);
  });
});
