// File: src/modules/leagues/standings/__tests__/formDots.spec.ts
// Verifica edge cases di getFormDots: null/empty, trim a 5, mapping risultati W/D/L.

import { getFormDots, getFormSummary } from '../utils/formDots';

describe('getFormDots', () => {
  it('returns empty array for null/empty', () => {
    expect(getFormDots(null)).toEqual([]);
    expect(getFormDots('')).toEqual([]);
  });

  it('trims to last 5 characters', () => {
    const dots = getFormDots('WWWWWW');
    expect(dots).toHaveLength(5);
  });

  it('maps W/D/L to correct colors', () => {
    const dots = getFormDots('WDL');
    expect(dots.length).toBe(3);
    expect(dots[0]?.result).toBe('W');
    expect(dots[1]?.result).toBe('D');
    expect(dots[2]?.result).toBe('L');
  });
});

describe('getFormSummary', () => {
  it('derives the last-five result sequence and its points', () => {
    expect(getFormSummary('WWDLW')).toEqual({
      results: ['W', 'W', 'D', 'L', 'W'],
      points: 10,
    });
    expect(getFormSummary('W?D')).toEqual({
      results: ['W', 'U', 'D'],
      points: 4,
    });
    expect(getFormSummary(null)).toEqual({ results: [], points: 0 });
  });
});
