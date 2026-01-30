// File: src/modules/match/completed/formations/__tests__/getLineups.service.test.ts
import type { SupabaseClientType } from '@/core/supabase';

import { getLineups } from '../services/getLineups';

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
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

describe('getLineups', () => {
  it('returns empty array when supabase client is missing', async () => {
    const rows = await getLineups(
      '1',
      undefined,
      null as unknown as Parameters<typeof getLineups>[2],
    );
    expect(rows).toEqual([]);
  });

  it('returns empty array for invalid fixture id', async () => {
    const rows = await getLineups('invalid', undefined, makeClient([]));
    expect(rows).toEqual([]);
  });

  it('returns parsed rows on success', async () => {
    const data = [
      {
        fixture_id: 1,
        team_id: 1,
        player_id: 10,
        formation_field: '1:1',
        captain: false,
        player: { id: 10, display_name: 'Player', jersey: 9, image_path: null },
      },
    ];
    const rows = await getLineups(1, undefined, makeClient(data));
    expect(rows).toEqual(data);
  });

  it('returns empty array on zod validation failure', async () => {
    const rows = await getLineups(1, undefined, makeClient([{ invalid: true }]));
    expect(rows).toEqual([]);
  });

  it('returns empty array when query throws', async () => {
    const rows = await getLineups(1, undefined, makeClient([], new Error('boom')));
    expect(rows).toEqual([]);
  });
});
