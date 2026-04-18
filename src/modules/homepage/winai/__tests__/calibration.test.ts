import { aggregateCalibrationRunsFromValuebets } from '../services/calibration';
import type { WinAiValuebetRow } from '../services/schemas';

const makeRow = (overrides: Partial<WinAiValuebetRow>): WinAiValuebetRow => ({
  id: '1',
  fixtureId: 1,
  leagueId: 10,
  marketId: 20,
  oddId: null,
  marketKey: 'match_total_shots',
  selectionKey: 'over',
  total: 2.5,
  odd: 2,
  outcome: 'win',
  createdAt: '2026-04-01T10:00:00.000Z',
  kickoffAt: '2026-04-01T12:00:00.000Z',
  fixtureLabel: 'Alpha vs Beta',
  homeTeam: 'Alpha',
  awayTeam: 'Beta',
  homeTeamLogo: null,
  awayTeamLogo: null,
  leagueName: 'Serie A',
  leagueLogo: null,
  marketLabel: 'Shots',
  calibrationRunId: 2,
  modelProbability: 0.7,
  expectedValue: 0.2,
  edge: 0.05,
  confidenceScore: 0.8,
  ...overrides,
});

describe('winai calibration aggregation', () => {
  it('aggregates runs and sorts them chronologically', () => {
    const runs = aggregateCalibrationRunsFromValuebets([
      makeRow({
        id: 'a',
        calibrationRunId: 9,
        createdAt: '2026-04-09T10:00:00.000Z',
        outcome: 'loss',
      }),
      makeRow({
        id: 'b',
        calibrationRunId: 2,
        createdAt: '2026-04-01T10:00:00.000Z',
        outcome: 'win',
      }),
      makeRow({
        id: 'c',
        calibrationRunId: 9,
        createdAt: '2026-04-10T10:00:00.000Z',
        outcome: 'win',
      }),
      makeRow({
        id: 'd',
        calibrationRunId: 2,
        createdAt: '2026-04-02T10:00:00.000Z',
        outcome: 'void',
      }),
    ]);

    expect(runs.map((run) => run.runId)).toEqual([2, 9]);
    expect(runs[0]).toMatchObject({
      wins: 1,
      losses: 0,
      voids: 1,
      settledCount: 2,
      winrate: 1,
    });
    expect(runs[1]).toMatchObject({
      wins: 1,
      losses: 1,
      voids: 0,
      settledCount: 2,
      winrate: 0.5,
    });
  });
});
