import { logger } from '@/core/logger/logger';
import { getSupabaseClient as getSupabaseClientMock } from '@/core/supabase';

import { getMatchEvents } from '../services/getMatchEvents';

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn().mockResolvedValue(undefined),
    info: jest.fn(),
  },
}));

type Resp = { data: unknown; error: unknown };

type Builder = {
  select: (s: string) => Builder;
  eq: (k: string, v: unknown) => Builder;
  neq: (k: string, v: unknown) => Builder;
  order: (k: string) => Builder;
  then: (onfulfilled: (value: Resp) => void) => unknown;
};

type SupabaseLike = {
  from: (table: string) => Builder;
};

function makeSupabase(resp: Resp): SupabaseLike {
  const builder: Builder = {
    select: () => builder,
    eq: () => builder,
    neq: () => builder,
    order: () => builder,
    then: (resolve) => resolve(resp),
  };
  return {
    from: () => builder,
  };
}

describe('services/getMatchEvents', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  test('returns error result and logs when no supabase client', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(null);
    const res = await getMatchEvents(1);
    expect(res).toMatchObject({
      status: 'error',
      errorCode: 'client',
    });
    expect(logger.error).toHaveBeenCalledWith('Match.Completed.Events.Fetch.Error', {
      fixtureId: 1,
      error: 'no-supabase-client',
    });
  });

  test('returns error result on supabase error', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(
      makeSupabase({ data: null, error: new Error('boom') }),
    );
    const res = await getMatchEvents(2);
    expect(res).toMatchObject({
      status: 'error',
      errorCode: 'fetch',
    });
    expect(logger.error).toHaveBeenCalled();
  });

  test('returns error result on validation failure', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(
      makeSupabase({ data: [{ id: null }], error: null }),
    );
    const res = await getMatchEvents(3);
    expect(res).toMatchObject({
      status: 'error',
      errorCode: 'parse',
    });
    expect(logger.error).toHaveBeenCalled();
  });

  test('returns empty result on semantic no-data', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(makeSupabase({ data: [], error: null }));
    const res = await getMatchEvents(4);
    expect(res).toEqual({
      status: 'empty',
      data: [],
    });
    expect(logger.info).toHaveBeenCalledWith('Match.Completed.Events.Fetch.Empty', {
      fixtureId: '4',
    });
  });

  test('returns success result on success and logs success', async () => {
    const good = [
      {
        id: 1,
        fixture_id: 5,
        minute: 12,
        type: { id: 14, name: 'Goal' },
        player: { id: 'p1', name: 'A', display_name: 'A', team_id: 't1' },
        related_player: null,
        player_id: 'p1',
      },
    ];
    (getSupabaseClientMock as jest.Mock).mockReturnValue(makeSupabase({ data: good, error: null }));
    const res = await getMatchEvents(5);
    expect(res).toEqual({
      status: 'success',
      data: good,
    });
    expect(logger.info).toHaveBeenCalledWith('Match.Completed.Events.Fetch.Success', {
      fixtureId: '5',
      count: 1,
    });
  });
});
