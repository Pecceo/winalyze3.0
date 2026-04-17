import { resolveWinAiSelectionLabel } from '../services/display';
import {
  deriveWinAiModelProbability,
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

  it('sorts valuebets by createdAt desc with stable cursor fields', () => {
    const page = normalizeWinAiValuebetsPage({
      items: [
        {
          id: 1,
          fixtureId: 11,
          selectionKey: 'over',
          total: 2.5,
          odd: 2.1,
          createdAt: '2026-04-01T10:00:00.000Z',
        },
        {
          id: 2,
          fixtureId: 12,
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
    expect(page.nextCursor).toBe('abc');
    expect(page.totalMatching).toBe(2);
  });

  it('resolves the line label for total-based selections', () => {
    expect(resolveWinAiSelectionLabel({ selectionKey: 'over', total: 2.5 })).toMatch(
      /^Over 2[.,]5$/,
    );
    expect(resolveWinAiSelectionLabel({ selectionKey: 'first_half_home', total: null })).toBe(
      'First Half Home',
    );
  });
});
