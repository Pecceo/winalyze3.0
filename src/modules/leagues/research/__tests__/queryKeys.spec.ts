import { researchKeys } from '../services/queryKeys';

describe('researchKeys', () => {
  it('builds the search key', () => {
    expect(researchKeys.search('12', 2025, 'inceppato', 25, 3, 2, 1)).toEqual([
      'leagues',
      'research',
      'search',
      'dateTimeCompactV3',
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
      'dateTimeCompactV3',
      '12',
      2025,
      'spento',
      27,
      5,
      3,
      2,
    ]);
  });
});
