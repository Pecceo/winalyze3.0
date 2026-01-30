import type { SupabaseClientType } from '@/core/supabase';

import { getCardEvents } from '../services/getCardEvents';
import { getGoalEvents } from '../services/getGoalEvents';
import { getSubstitutionEvents } from '../services/getSubstitutionEvents';

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

type QueryResult<T> = { data: T | null; error: unknown };

type QueryBuilder<T> = {
  select: jest.Mock;
  eq: jest.Mock;
  in: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  abortSignal: jest.Mock;
  then: (resolve: (value: QueryResult<T>) => void, reject: (err: unknown) => void) => void;
};

const makeQuery = <T>(data: T, error: unknown = null): QueryBuilder<T> => {
  const query = {
    select: jest.fn(),
    eq: jest.fn(),
    in: jest.fn(),
    order: jest.fn(),
    limit: jest.fn(),
    abortSignal: jest.fn(),
    then: (resolve: (value: QueryResult<T>) => void, reject: (err: unknown) => void) =>
      Promise.resolve({ data, error }).then(resolve, reject),
  } as QueryBuilder<T>;
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.abortSignal.mockReturnValue(query);
  return query as QueryBuilder<T>;
};

const makeClient = <T>(data: T, error: unknown = null) =>
  ({ from: jest.fn(() => makeQuery<T>(data, error)) }) as unknown as SupabaseClientType;

describe('getCardEvents', () => {
  it('returns empty array when supabase client is missing', async () => {
    const result = await getCardEvents(
      '1',
      undefined,
      null as unknown as Parameters<typeof getCardEvents>[2],
    );
    expect(result).toEqual([]);
  });

  it('returns empty array for invalid fixture id', async () => {
    const result = await getCardEvents('invalid', undefined, makeClient([]));
    expect(result).toEqual([]);
  });

  it('returns parsed rows on success', async () => {
    const data = [{ player_id: 1, minute: 10, type: 19 }];
    const result = await getCardEvents(1, undefined, makeClient(data));
    expect(result).toEqual(data);
  });

  it('returns empty array on zod validation failure', async () => {
    const result = await getCardEvents(1, undefined, makeClient([{ player_id: { bad: true } }]));
    expect(result).toEqual([]);
  });
});

describe('getGoalEvents', () => {
  it('returns empty array for invalid fixture id', async () => {
    const result = await getGoalEvents('bad', undefined, makeClient([]));
    expect(result).toEqual([]);
  });

  it('returns parsed rows on success', async () => {
    const data = [{ player_id: 1, related_player_id: 2, minute: 12, type: 14 }];
    const result = await getGoalEvents(1, undefined, makeClient(data));
    expect(result).toEqual(data);
  });

  it('returns empty array on zod validation failure', async () => {
    const result = await getGoalEvents(1, undefined, makeClient([{ minute: { bad: true } }]));
    expect(result).toEqual([]);
  });
});

describe('getSubstitutionEvents', () => {
  it('returns empty array for invalid fixture id', async () => {
    const result = await getSubstitutionEvents('bad', undefined, makeClient([]));
    expect(result).toEqual([]);
  });

  it('returns parsed rows on success', async () => {
    const data = [
      {
        id: 1,
        fixture_id: 1,
        minute: 60,
        player: { id: 10, display_name: 'In Player' },
        related_player: { id: 11, display_name: 'Out Player' },
      },
    ];
    const result = await getSubstitutionEvents(1, undefined, makeClient(data));
    expect(result).toEqual(data);
  });

  it('returns empty array on zod validation failure', async () => {
    const result = await getSubstitutionEvents(1, undefined, makeClient([{ invalid: true }]));
    expect(result).toEqual([]);
  });
});
