import { getFixtureRound, isFirstMatchday } from '../getFixtureRound';

function mockClient(row: { round: string | null } | null) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          abortSignal: async () => ({ data: row ? [row] : [], error: null }),
        }),
      }),
    }),
  } as never;
}

describe('getFixtureRound', () => {
  test('ritorna il round quando presente', async () => {
    const round = await getFixtureRound(123, mockClient({ round: '1' }));
    expect(round).toBe('1');
  });

  test('ritorna null se assente', async () => {
    const round = await getFixtureRound(123, mockClient(null));
    expect(round).toBeNull();
  });
});

describe('isFirstMatchday', () => {
  test('true solo per round "1"', () => {
    expect(isFirstMatchday('1')).toBe(true);
    expect(isFirstMatchday('2')).toBe(false);
    expect(isFirstMatchday(null)).toBe(false);
    expect(isFirstMatchday(undefined)).toBe(false);
  });
});
