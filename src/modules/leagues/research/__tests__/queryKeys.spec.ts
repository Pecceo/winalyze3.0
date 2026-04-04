import { researchKeys } from '../services/queryKeys';

describe('researchKeys', () => {
  it('builds the search key', () => {
    expect(researchKeys.search('12', 2025, 'inceppato', 25, 3, 2, 1)).toEqual([
      'leagues',
      'research',
      'search',
      '12',
      2025,
      'inceppato',
      25,
      3,
      2,
      1,
    ]);
  });

  it('builds distinct search keys for new research categories', () => {
    expect(researchKeys.search('12', 2025, 'spento', 27, 5, 3, 2)).toEqual([
      'leagues',
      'research',
      'search',
      '12',
      2025,
      'spento',
      27,
      5,
      3,
      2,
    ]);
  });

  it('uses defaults for base players', () => {
    expect(researchKeys.basePlayers('9', null, 27)).toEqual([
      'leagues',
      'research',
      'basePlayers',
      '9',
      'none',
      27,
    ]);
  });

  it('uses defaults for match stats', () => {
    expect(researchKeys.matchStats('9', undefined)).toEqual([
      'leagues',
      'research',
      'matchStats',
      '9',
      'none',
    ]);
  });
});
