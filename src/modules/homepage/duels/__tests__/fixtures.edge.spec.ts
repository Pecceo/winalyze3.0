/* eslint-disable @typescript-eslint/no-explicit-any */ // Manteniamo per mock rapidi, ma sostituiamo any principali con tipi.
/**
 * Edge tests: resolveUpcomingFixtureId - leagueId filter, LIVE-only, and error handling
 */
import { supabase } from '@/core/supabase';

import { resolveUpcomingFixtureId } from '../services/fixtures';

// Mock supabase with call tracking
interface ScenarioResult {
  data: Array<{ id: number; [k: string]: unknown }> | null;
  error: Error | null;
}
interface Scenario {
  futureResult: ScenarioResult;
  liveResult: ScenarioResult;
}
interface EqCall {
  col: string;
  val: unknown;
}
type ResolveFn = (r: ScenarioResult) => void;

jest.mock('@/core/supabase', () => {
  let scenario: Scenario = {
    futureResult: { data: [], error: null },
    liveResult: { data: [], error: null },
  };
  const eqCalls: EqCall[] = [];
  const setScenario = (s: Scenario) => (scenario = s);
  const getCalls = () => ({ eqCalls: [...eqCalls] });
  const clearCalls = () => (eqCalls.length = 0);

  const makeBuilder = (kind: 'future' | 'live') => ({
    or: () => makeBuilder(kind),
    gte: () => makeBuilder(kind),
    order: () => makeBuilder(kind),
    limit: () => makeBuilder(kind),
    eq: (col: string, val: unknown) => {
      eqCalls.push({ col, val });
      return makeBuilder(col === 'status' && val === 'LIVE' ? 'live' : kind);
    },
    then: (resolve: ResolveFn) =>
      resolve(kind === 'live' ? scenario.liveResult : scenario.futureResult),
  });

  const client = {
    __setScenario: setScenario,
    __getCalls: getCalls,
    __clearCalls: clearCalls,
    from: (_table: string) => ({ select: () => makeBuilder('future') }),
  } as const;

  return { supabase: client, getSupabaseClient: () => client };
});

// Silence logger and zod for this unit scope
jest.mock(
  '@/src/core/logger/logger',
  () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }),
  {
    virtual: true,
  },
);

jest.mock('zod', () => {
  const ok = {
    object: () => ({ safeParse: (v: any) => ({ success: true, data: v, error: { issues: [] } }) }),
    number: () => ({ nullable: () => ({ optional: () => ({}) }) }),
    string: () => ({
      nullable: () => ({ optional: () => ({ default: () => ({}) }) }),
      min: () => ({}),
    }),
  };
  return { __esModule: true, z: ok, default: ok };
});

function setSupabaseScenario(s: Scenario) {
  (supabase as unknown as { __setScenario: (next: Scenario) => void }).__setScenario(s);
}
function getSupabaseCalls() {
  return (supabase as unknown as { __getCalls: () => { eqCalls: EqCall[] } }).__getCalls();
}
function clearSupabaseCalls() {
  (supabase as unknown as { __clearCalls: () => void }).__clearCalls();
}

describe('resolveUpcomingFixtureId - edge', () => {
  beforeEach(() => clearSupabaseCalls());

  test('applica filtro leagueId (eq su league_id)', async () => {
    setSupabaseScenario({
      futureResult: { data: [{ id: 321 }], error: null },
      liveResult: { data: [], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 1, awayTeamId: 2, leagueId: 77 });
    expect(id).toBe(321);
    const { eqCalls } = getSupabaseCalls();
    expect(eqCalls.some((c: EqCall) => c.col === 'league_id' && String(c.val) === '77')).toBe(true);
  });

  test('LIVE-only con leagueId ritorna id live', async () => {
    setSupabaseScenario({
      futureResult: { data: [], error: null },
      liveResult: { data: [{ id: 654 }], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 5, awayTeamId: 6, leagueId: '88' });
    expect(id).toBe(654);
    const { eqCalls } = getSupabaseCalls();
    // ci aspettiamo due eq su status=LIVE e league_id=88 (ordine non garantito)
    expect(eqCalls.some((c: EqCall) => c.col === 'status' && c.val === 'LIVE')).toBe(true);
    expect(eqCalls.some((c: EqCall) => c.col === 'league_id' && String(c.val) === '88')).toBe(true);
  });

  test('errori supabase portano a null', async () => {
    setSupabaseScenario({
      futureResult: { data: null, error: new Error('boom') },
      liveResult: { data: [], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 1, awayTeamId: 2 });
    expect(id).toBeNull();
  });
});
