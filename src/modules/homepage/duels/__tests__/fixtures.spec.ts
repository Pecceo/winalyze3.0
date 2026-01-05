/* eslint-disable @typescript-eslint/no-explicit-any */ // Manteniamo per compat test legacy, ma sostituiamo any locali con tipi più stretti.
/**
 * Test: resolveUpcomingFixtureId
 */
import { supabase } from '@/core/supabase';

import { resolveUpcomingFixtureId } from '../services/fixtures';

// Mock supabase client with chainable query builders
interface ScenarioResult {
  data: Array<{ id: number; [k: string]: unknown }> | null;
  error: Error | null;
}
interface Scenario {
  futureResult: ScenarioResult;
  liveResult: ScenarioResult;
}
type ResolveFn = (r: ScenarioResult) => void;

jest.mock('@/core/supabase', () => {
  let scenario: Scenario = {
    futureResult: { data: [], error: null },
    liveResult: { data: [], error: null },
  };
  const setScenario = (s: Scenario) => (scenario = s);

  const makeBuilder = (kind: 'future' | 'live') => ({
    or: () => makeBuilder(kind),
    gte: () => makeBuilder(kind),
    order: () => makeBuilder(kind),
    limit: () => makeBuilder(kind),
    eq: (col: string, val: unknown) =>
      makeBuilder(col === 'status' && val === 'LIVE' ? 'live' : kind),
    then: (resolve: ResolveFn) =>
      resolve(kind === 'live' ? scenario.liveResult : scenario.futureResult),
  });

  const client = {
    __setScenario: setScenario,
    from: (_table: string) => ({
      select: () => makeBuilder('future'),
    }),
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
    object: () => ({
      safeParse: (v: any) => ({ success: true, data: v, error: { issues: [] } }),
    }),
    number: () => ({ nullable: () => ({ optional: () => ({}) }) }),
    string: () => ({
      nullable: () => ({ optional: () => ({ default: () => ({}) }) }),
      min: () => ({}),
    }),
  };
  return { __esModule: true, z: ok, default: ok };
});

// Helper to set scenario in mock
function setSupabaseScenario(s: Scenario) {
  (supabase as unknown as { __setScenario: (next: Scenario) => void }).__setScenario(s);
}

describe('resolveUpcomingFixtureId', () => {
  test('restituisce id del match futuro se presente', async () => {
    setSupabaseScenario({
      futureResult: { data: [{ id: 123 }], error: null },
      liveResult: { data: [], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 1, awayTeamId: 2 });
    expect(id).toBe(123);
  });

  test('fallback a LIVE se nessuna futura', async () => {
    setSupabaseScenario({
      futureResult: { data: [], error: null },
      liveResult: { data: [{ id: 456 }], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 1, awayTeamId: 2 });
    expect(id).toBe(456);
  });

  test('null se nessuna futura o live', async () => {
    setSupabaseScenario({
      futureResult: { data: [], error: null },
      liveResult: { data: [], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 1, awayTeamId: 2 });
    expect(id).toBeNull();
  });

  test('righe invalide ma con id ritornano comunque id', async () => {
    setSupabaseScenario({
      futureResult: { data: [{ id: 789, foo: 'bar' }], error: null },
      liveResult: { data: [], error: null },
    });
    const id = await resolveUpcomingFixtureId({ homeTeamId: 1, awayTeamId: 2 });
    expect(id).toBe(789);
  });
});
