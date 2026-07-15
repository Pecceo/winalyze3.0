import { formatPlayerName as sharedFormat } from '@/shared/utils/format';

import type { CategoryField } from '../services/schemas';
import {
  compactPlayerName,
  formatPlayerName,
  getCategoryFormatter,
  CATEGORY_FORMATTERS,
  defaultFormatter,
} from '../utils/formatters';

jest.mock('@/shared/utils/format', () => ({
  formatPlayerName: jest.fn((name: string) => name.toUpperCase()),
}));

describe('formatters', () => {
  it('returns formatter per category and formats decimals', () => {
    expect(getCategoryFormatter('rating_avg')(7.234)).toBe('7.2');
    expect(getCategoryFormatter('total_goals')(3)).toBe('3');
    expect(getCategoryFormatter('goal_assist_total')(9)).toBe('9');
  });

  it('falls back to default formatter when field unknown or missing', () => {
    expect(getCategoryFormatter(undefined)(5)).toBe('5');
    expect(getCategoryFormatter('not-a-field' as unknown as CategoryField)(9)).toBe(
      defaultFormatter(9),
    );
  });

  it('wraps shared format safely', () => {
    expect(formatPlayerName('foo')).toBe('FOO');
  });

  it('uses safe fallback when shared formatter throws', () => {
    const sharedMock = sharedFormat as jest.Mock;
    sharedMock.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    expect(formatPlayerName('bar')).toBe('bar');
  });

  it('compacts player names to initial and surname', () => {
    expect(compactPlayerName('Lautaro Martinez')).toBe('L. Martinez');
    expect(compactPlayerName('Donyell Malen')).toBe('D. Malen');
    expect(compactPlayerName('  Lautaro   Martinez  ')).toBe('L. Martinez');
    expect(compactPlayerName('Neymar')).toBe('Neymar');
    expect(compactPlayerName('L. Martinez')).toBe('L. Martinez');
  });

  it('exposes CATEGORY_FORMATTERS for all fields', () => {
    expect(Object.keys(CATEGORY_FORMATTERS).length).toBeGreaterThan(0);
    expect(CATEGORY_FORMATTERS.rating_avg(5.555)).toBe('5.6');
  });
});
