import {
  deriveWinAiModelProbability,
  normalizeWinAiBankrollBetsPage,
  normalizeWinAiOutcome,
  normalizeWinAiValuebetsPage,
} from '../services/queries';

describe('winai queries normalization', () => {
  it('normalizes outcomes from boolean, text and null inputs', () => {
    expect(normalizeWinAiOutcome(true)).toBe('win');
    expect(normalizeWinAiOutcome(false)).toBe('loss');
    expect(normalizeWinAiOutcome('VOID')).toBe('void');
    expect(normalizeWinAiOutcome(null)).toBe('pending');
  });

  it('derives model probability from explicit value, edge and expected value', () => {
    expect(deriveWinAiModelProbability({ modelProbability: 0.61, odd: 2.1 })).toBe(0.61);
    expect(deriveWinAiModelProbability({ odd: 2, edge: 0.08 })).toBeCloseTo(0.58, 5);
    expect(deriveWinAiModelProbability({ odd: 2, expectedValue: 0.3 })).toBeCloseTo(0.65, 5);
    expect(deriveWinAiModelProbability({ odd: 1 })).toBeNull();
  });

  it('sorts pending valuebets by createdAt desc and keeps oddId in the payload', () => {
    const page = normalizeWinAiValuebetsPage({
      items: [
        {
          id: 1,
          fixtureId: 11,
          oddId: 20,
          selectionKey: 'over',
          total: 2.5,
          odd: 2.1,
          createdAt: '2026-04-01T10:00:00.000Z',
        },
        {
          id: 2,
          fixtureId: 12,
          oddId: 21,
          selectionKey: 'under',
          total: 3.5,
          odd: 1.9,
          createdAt: '2026-04-03T10:00:00.000Z',
        },
      ],
      nextCursor: 'abc',
      totalMatching: 2,
    });

    expect(page.items.map((item) => item.id)).toEqual(['2', '1']);
    expect(page.items[0]?.oddId).toBe(21);
    expect(page.nextCursor).toBe('abc');
    expect(page.totalMatching).toBe(2);
  });

  it('sorts bankroll history by settledAt desc and keeps only settled outcomes', () => {
    const page = normalizeWinAiBankrollBetsPage({
      items: [
        {
          id: 1,
          fixtureId: 11,
          marketId: 8,
          marketLabel: 'Double Chance',
          selectionKey: 'yes',
          outcome: 'win',
          odd: 2.1,
          createdAt: '2026-04-01T10:00:00.000Z',
          settledAt: '2026-04-05T10:00:00.000Z',
        },
        {
          id: 2,
          fixtureId: 12,
          marketId: 9,
          marketLabel: 'BTTS',
          selectionKey: 'no',
          outcome: 'loss',
          odd: 1.9,
          createdAt: '2026-04-02T10:00:00.000Z',
          settledAt: '2026-04-06T10:00:00.000Z',
        },
      ],
      nextCursor: 'bankroll-cursor',
      totalMatching: 2,
    });

    expect(page.items.map((item) => item.id)).toEqual(['2', '1']);
    expect(page.items[0]?.settledAt).toBe('2026-04-06T10:00:00.000Z');
    expect(page.totalMatching).toBe(2);
  });
});
