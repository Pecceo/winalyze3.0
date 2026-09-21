// File: src/modules/leagues/matchday/__tests__/fetchMatchWinnerOdds.test.ts
// Descrizione: Test quote 1X2 mediane (aggregazione + fetcher batch).

import { fetchMatchWinnerOdds, median } from '../services/fetchMatchWinnerOdds';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

function makeClient(input: { data?: unknown; error?: unknown; throwError?: unknown }) {
  return {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        in: jest.fn(() => ({
          eq: jest.fn(() => ({
            abortSignal: jest.fn(async () => {
              if (input.throwError) throw input.throwError;
              return { data: input.data ?? [], error: input.error ?? null };
            }),
          })),
        })),
      })),
    })),
  };
}

const row = (fixtureId: number, label: string, value: number, stopped = false) => ({
  fixture_id: fixtureId,
  label,
  value,
  stopped,
});

describe('median', () => {
  it('computes odd/even medians and filters invalid odds', () => {
    expect(median([2.0, 3.0, 10.0])).toBe(3.0);
    expect(median([2.0, 3.0])).toBe(2.5);
    expect(median([2.0, Number.NaN, 0.5, 3.0])).toBe(2.5);
    expect(median([])).toBeNull();
    expect(median([0.9])).toBeNull();
  });
});

describe('fetchMatchWinnerOdds', () => {
  it('aggregates per fixture and outcome, skipping stopped rows', async () => {
    const client = makeClient({
      data: [
        row(1, 'Home', 2.5),
        row(1, 'Home', 2.7),
        row(1, 'Home', 2.9),
        row(1, 'Draw', 3.3),
        row(1, 'Away', 2.4),
        row(1, 'Away', 9.9, true),
        row(2, 'Home', 1.5),
      ],
    });
    const out = await fetchMatchWinnerOdds([1, 2], undefined, client as never);
    expect(out['1']).toEqual({ home: 2.7, draw: 3.3, away: 2.4 });
    expect(out['2']).toEqual({ home: 1.5, draw: null, away: null });
  });

  it('returns empty map for no ids, errors and aborts', async () => {
    expect(await fetchMatchWinnerOdds([], undefined, makeClient({}) as never)).toEqual({});
    expect(
      await fetchMatchWinnerOdds([1], undefined, makeClient({ error: new Error('boom') }) as never),
    ).toEqual({});
    expect(
      await fetchMatchWinnerOdds(
        [1],
        undefined,
        makeClient({ throwError: { name: 'AbortError' } }) as never,
      ),
    ).toEqual({});
  });

  it('returns empty map on invalid payload', async () => {
    const client = makeClient({ data: [{ bad: true }] });
    expect(await fetchMatchWinnerOdds([1], undefined, client as never)).toEqual({});
  });
});
