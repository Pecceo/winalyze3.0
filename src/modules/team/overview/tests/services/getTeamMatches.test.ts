import { getSupabaseClient } from '@/core/supabase';
import { getTeamMatches } from '@/modules/team/overview/services/getTeamMatches';

// Mock supabase client with chainable query builders
jest.mock('@/core/supabase', () => {
  let scenario: any = { result: { data: [], error: null } };
  const setScenario = (s: any) => (scenario = s);

  const builder = {
    or: () => builder,
    eq: () => builder,
    order: () => builder,
    limit: () => builder,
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

jest.mock('../../services/schemas', () => {
  return {
    __esModule: true,
    FixtureListSchema: { parse: (v: any) => v },
  };
});

function setSupabaseScenario(s: any) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (scenario: unknown) => void;
  };
  client.__setScenario(s);
}

describe('getTeamMatches', () => {
  test('returns parsed fixtures on success', async () => {
    setSupabaseScenario({
      result: {
        data: [
          { id: 1, status: 'FT' },
          { id: 2, status: 'AET' },
          { id: 3, status: 'FT_PEN' },
          { id: 4, status: 'LIVE' },
        ],
        error: null,
      },
    });
    const res = await getTeamMatches('10', undefined, 2);
    expect(res).toEqual([
      { id: 1, status: 'FT' },
      { id: 2, status: 'AET' },
    ]);
  });

  test('returns [] on error', async () => {
    setSupabaseScenario({ result: { data: null, error: new Error('db') } });
    const res = await getTeamMatches('10', undefined, 2);
    expect(res).toEqual([]);
  });
});
