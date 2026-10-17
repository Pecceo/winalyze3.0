import { settleSelection } from '../markets';

describe('settleSelection', () => {
  it.each([
    ['1X', { market: 'double_chance', pick: '1x' } as const, 1, 0, 'win'],
    ['X2', { market: 'double_chance', pick: 'x2' } as const, 0, 1, 'win'],
    ['12 home win', { market: 'double_chance', pick: '12' } as const, 1, 0, 'win'],
    ['12 away win', { market: 'double_chance', pick: '12' } as const, 0, 1, 'win'],
    ['12 draw', { market: 'double_chance', pick: '12' } as const, 1, 1, 'loss'],
  ])(
    'settles Double Chance %s by its existing contract',
    (_label, selection, home, away, expected) => {
      expect(settleSelection(home, away, selection)).toBe(expected);
    },
  );

  it.each([
    ['home win', { market: 'dnb', pick: 'home' } as const, 2, 1, 'win'],
    ['away loss', { market: 'dnb', pick: 'away' } as const, 2, 1, 'loss'],
    ['draw is void', { market: 'dnb', pick: 'home' } as const, 1, 1, 'void'],
  ])(
    'settles DNB %s without changing its existing contract',
    (_label, selection, home, away, expected) => {
      expect(settleSelection(home, away, selection)).toBe(expected);
    },
  );
});
