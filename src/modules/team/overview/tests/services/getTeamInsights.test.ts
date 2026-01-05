/* eslint-disable @typescript-eslint/no-explicit-any */
import { getTeamInsights } from '@/modules/team/overview/services/getTeamInsights';

jest.mock('@/core/supabase', () => {
  let scenario: any = {
    season: { data: { avg_shots_for: 5 }, error: null },
    last10: { data: { avg_shots_for: 8 }, error: null },
    last5: { data: { avg_shots_for: 9 }, error: null },
  };
  const setScenario = (s: any) => (scenario = s);

  const makeBuilder = (kind: 'season' | 'last10' | 'last5') => ({
    select: () => makeBuilder(kind),
    eq: () => makeBuilder(kind),
    maybeSingle: () => makeBuilder(kind),
    then: (resolve: any) => resolve(scenario[kind]),
  });

  const client: any = {
    __setScenario: setScenario,
    from: (table: string) => {
      // Important: check the specific last10/last5 tables BEFORE the generic _stats match
      if (table.includes('team_last10_')) return makeBuilder('last10');
      if (table.includes('team_last5_')) return makeBuilder('last5');
      if (table.endsWith('_stats')) return makeBuilder('season');
      return makeBuilder('season');
    },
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
  InsightListSchema: { parse: (v: any) => v },
}));

function setSupabaseScenario(s: any) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const core = require('@/core/supabase');
  const client = core.getSupabaseClient();
  client.__setScenario(s);
}

describe('getTeamInsights', () => {
  test('builds insights when deltas >= 2', async () => {
    setSupabaseScenario({
      season: { data: { avg_shots_for: 5 }, error: null },
      last10: { data: { avg_shots_for: 8 }, error: null },
      last5: { data: { avg_shots_for: 9 }, error: null },
    });
    const res = await getTeamInsights('10', 'Team X');
    expect(res.length).toBeGreaterThan(0);
    expect(res[0].message).toContain('Team X');
  });

  test('returns [] when any dataset missing', async () => {
    setSupabaseScenario({
      season: { data: null, error: null },
      last10: { data: {}, error: null },
      last5: { data: {}, error: null },
    });
    const res = await getTeamInsights('10');
    expect(res).toEqual([]);
  });
});
