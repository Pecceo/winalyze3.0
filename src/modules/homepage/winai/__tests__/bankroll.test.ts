import {
  computeFlatBankrollSummary,
  computeKellyBankrollSummary,
  resolveKellyFraction,
} from '../services/bankroll';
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
  outcome: 'pending',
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

describe('winai bankroll strategies', () => {
  it('computes flat bankroll using fixed 1u stakes', () => {
    const summary = computeFlatBankrollSummary([
      makeRow({ id: 'win', outcome: 'win', odd: 2.2 }),
      makeRow({ id: 'loss', outcome: 'loss' }),
      makeRow({ id: 'void', outcome: 'void' }),
      makeRow({ id: 'pending', outcome: 'pending' }),
    ]);

    expect(summary.betsSettled).toBe(3);
    expect(summary.bankroll).toBeCloseTo(100.2, 5);
    expect(summary.profit).toBeCloseTo(0.2, 5);
    expect(summary.turnover).toBe(3);
    expect(summary.wins).toBe(1);
    expect(summary.losses).toBe(1);
    expect(summary.voids).toBe(1);
  });

  it('caps and floors prudent kelly stake fractions', () => {
    expect(resolveKellyFraction(0.7, 2)).toBeCloseTo(0.02, 5);
    expect(resolveKellyFraction(0.505, 2)).toBeCloseTo(0.005, 5);
    expect(resolveKellyFraction(null, 2)).toBe(0);
  });

  it('computes prudent kelly bankroll and skips rows with missing probability', () => {
    const summary = computeKellyBankrollSummary([
      makeRow({ id: 'win', outcome: 'win', odd: 2, modelProbability: 0.7 }),
      makeRow({
        id: 'ignored',
        outcome: 'loss',
        odd: 2,
        modelProbability: null,
        createdAt: '2026-04-02T10:00:00.000Z',
      }),
      makeRow({
        id: 'loss',
        outcome: 'loss',
        odd: 2,
        modelProbability: 0.7,
        createdAt: '2026-04-03T10:00:00.000Z',
      }),
    ]);

    expect(summary.betsSettled).toBe(2);
    expect(summary.turnover).toBeCloseTo(4.04, 2);
    expect(summary.profit).toBeCloseTo(-0.04, 2);
    expect(summary.bankroll).toBeCloseTo(99.96, 2);
  });
});
