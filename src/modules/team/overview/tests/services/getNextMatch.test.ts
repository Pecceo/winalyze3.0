/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSupabaseClient } from '@/core/supabase';
import { getNextMatch } from '@/modules/team/overview/services/getNextMatch';

jest.mock('@/core/supabase', () => {
  let scenario: any = { result: { data: null, error: null } };
  const setScenario = (s: any) => (scenario = s);

  const builder = {
    or: () => builder,
    in: () => builder,
    order: () => builder,
    limit: () => builder,
    maybeSingle: () => builder,
    select: () => builder,
    then: (resolve: any) => resolve(scenario.result),
  };

  const client: any = {
    __setScenario: setScenario,
    from: () => builder,
  };

  return { __esModule: true, getSupabaseClient: () => client };
});

jest.mock(
  '@/src/core/logger/logger',
  () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }),
  { virtual: true },
);

jest.mock('../../services/schemas', () => ({
  __esModule: true,
  FixtureRowSchema: { parse: (v: any) => v },
}));

function setSupabaseScenario(s: any) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (scenario: unknown) => void;
  };
  client.__setScenario(s);
}

describe('getNextMatch', () => {
  test('returns parsed match on success', async () => {
    setSupabaseScenario({ result: { data: { id: 2 }, error: null } });
    const res = await getNextMatch('10');
    expect(res).toEqual({ id: 2 });
  });

  test('returns null on no data', async () => {
    setSupabaseScenario({ result: { data: null, error: null } });
    const res = await getNextMatch('10');
    expect(res).toBeNull();
  });

  test('returns null on error', async () => {
    setSupabaseScenario({ result: { data: null, error: new Error('db') } });
    const res = await getNextMatch('10');
    expect(res).toBeNull();
  });
});
