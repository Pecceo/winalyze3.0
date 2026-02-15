import { track } from '@/core/analytics';

import {
  backfillCompletedLeaguePredictions,
  backfillCompletedPredictionsGlobal,
} from '../services/queries';
import { createSupabaseMock } from '../test-utils';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

describe('queries backfill', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns zero counters for invalid league id', async () => {
    const client = createSupabaseMock([]);
    await expect(backfillCompletedLeaguePredictions(Number.NaN, { client })).resolves.toEqual({
      processed: 0,
      generated: 0,
      skipped: 0,
      failed: 0,
    });
  });

  test('returns zero counters when league has no completed fixtures', async () => {
    const client = createSupabaseMock([{ table: 'fixtures', kind: 'then', data: [] }]);
    await expect(backfillCompletedLeaguePredictions(39, { client })).resolves.toEqual({
      processed: 0,
      generated: 0,
      skipped: 0,
      failed: 0,
    });
  });

  test('skips fixtures already emitted and settled', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'then',
        data: [
          { id: 1, league_id: 39, home_team_id: 10, away_team_id: 20, referee_id: null },
          { id: 2, league_id: 39, home_team_id: 30, away_team_id: 40, referee_id: null },
        ],
      },
      { table: 'prediction_emissions', kind: 'then', data: [{ fixture_id: 1 }, { fixture_id: 2 }] },
      {
        table: 'prediction_settlements',
        kind: 'then',
        data: [{ fixture_id: 1 }, { fixture_id: 2 }],
      },
    ]);
    await expect(backfillCompletedLeaguePredictions(39, { client })).resolves.toEqual({
      processed: 0,
      generated: 0,
      skipped: 2,
      failed: 0,
    });
  });

  test('counts fixture failure when pending row has invalid team ids', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'then',
        data: [{ id: 1, league_id: 39, home_team_id: null, away_team_id: 20, referee_id: null }],
      },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      { table: 'prediction_settlements', kind: 'then', data: [] },
      { table: 'teams', kind: 'then', data: [] },
    ]);
    await expect(backfillCompletedLeaguePredictions(39, { client })).resolves.toEqual({
      processed: 1,
      generated: 0,
      skipped: 0,
      failed: 1,
    });
  });

  test('global backfill returns zero counters when no leagues discovered', async () => {
    const client = createSupabaseMock([{ table: 'fixtures', kind: 'then', data: [] }]);
    await expect(backfillCompletedPredictionsGlobal({ client })).resolves.toEqual({
      leagues: 0,
      failedLeagues: 0,
      processed: 0,
      generated: 0,
      skipped: 0,
      failed: 0,
    });
  });

  test('global backfill counts failed leagues when league backfill throws', async () => {
    const client = createSupabaseMock([
      { table: 'fixtures', kind: 'then', data: [{ league_id: 39 }] },
      {
        table: 'fixtures',
        kind: 'then',
        assert: () => {
          throw new Error('fixtures boom');
        },
      },
    ]);

    const out = await backfillCompletedPredictionsGlobal({
      client,
      maxLeagues: 1,
      maxFixturesPerLeague: 5,
      leagueConcurrency: 1,
      fixtureConcurrency: 1,
    });

    expect(out.leagues).toBe(1);
    expect(out.failedLeagues).toBe(1);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Predictions.Backfill.Global.Error',
      expect.objectContaining({ leagueId: 39 }),
    );
  });
});
