// File: src/modules/leagues/standings/__tests__/fixtureStats.spec.ts
// Descrizione: Test del compute split casa/trasferta + statistiche gol da fixtures FT.

import {
  computeTeamSplits,
  fetchSeasonFixtureStats,
  type FixtureResultRow,
} from '../services/fetchSeasonFixtureStats';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

const fx = (
  home: number,
  away: number,
  scoreHome: number,
  scoreAway: number,
): FixtureResultRow => ({
  home_team_id: home,
  away_team_id: away,
  score_home: scoreHome,
  score_away: scoreAway,
});

describe('computeTeamSplits', () => {
  it('computes venue splits with points and goal stats', () => {
    const rows = [
      fx(1, 2, 3, 1), // team1 casa: V, over, btts
      fx(2, 1, 0, 0), // team1 trasferta: N, under, no btts
      fx(1, 3, 1, 2), // team1 casa: P, over, btts
    ];
    const splits = computeTeamSplits(rows);

    expect(splits['1'].home).toEqual({
      played: 2,
      won: 1,
      draw: 0,
      lost: 1,
      goalsFor: 4,
      goalsAgainst: 3,
      points: 3,
    });
    expect(splits['1'].away).toEqual({
      played: 1,
      won: 0,
      draw: 1,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 1,
    });
    // team1: 3 partite, gol totali 4+0+3=7, over 2/3, btts 2/3
    expect(splits['1'].goals.played).toBe(3);
    expect(splits['1'].goals.avgTotalGoals).toBeCloseTo(7 / 3, 5);
    expect(splits['1'].goals.over25Pct).toBe(67);
    expect(splits['1'].goals.bttsPct).toBe(67);

    // il totale punti coincide con la somma dei venue (proprietà validata anche in DB)
    const total = splits['1'].home.points + splits['1'].away.points;
    expect(total).toBe(4);
  });

  it('skips rows without scores and handles empty input', () => {
    expect(computeTeamSplits([])).toEqual({});
    const splits = computeTeamSplits([
      { home_team_id: 1, away_team_id: 2, score_home: null, score_away: null },
    ]);
    expect(splits).toEqual({});
  });
});

function makeClient(input: { data?: unknown; error?: unknown; throwError?: unknown }) {
  return {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            in: jest.fn(() => ({
              abortSignal: jest.fn(async () => {
                if (input.throwError) throw input.throwError;
                return { data: input.data ?? [], error: input.error ?? null };
              }),
            })),
          })),
        })),
      })),
    })),
  };
}

describe('fetchSeasonFixtureStats', () => {
  it('fetches, validates and computes', async () => {
    const client = makeClient({ data: [fx(1, 2, 2, 1)] });
    const out = await fetchSeasonFixtureStats(444, 26781, undefined, client as never);
    expect(out['1'].home.points).toBe(3);
    expect(out['2'].away.points).toBe(0);
  });

  it('returns empty on invalid ids, errors and bad payload', async () => {
    expect(await fetchSeasonFixtureStats('x', 1, undefined, makeClient({}) as never)).toEqual({});
    expect(await fetchSeasonFixtureStats(1, null, undefined, makeClient({}) as never)).toEqual({});
    expect(
      await fetchSeasonFixtureStats(
        1,
        2,
        undefined,
        makeClient({ error: new Error('x') }) as never,
      ),
    ).toEqual({});
    expect(
      await fetchSeasonFixtureStats(1, 2, undefined, makeClient({ data: [{ bad: 1 }] }) as never),
    ).toEqual({});
  });
});
