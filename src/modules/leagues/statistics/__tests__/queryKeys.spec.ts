// File: src/modules/leagues/statistics/__tests__/queryKeys.spec.ts
// Descrizione: Test leggeri sulle query keys per garantire formato e stabilità.

import { leaguesStatisticsKeys } from '../services/queryKeys';

describe('leaguesStatisticsKeys', () => {
  it('league key è composta solo da primitivi', () => {
    const key = leaguesStatisticsKeys.league('123', 2026);
    expect(Array.isArray(key)).toBe(true);
    key.forEach((part) => {
      const t = typeof part;
      expect(['string', 'number', 'boolean', 'undefined']).toContain(t);
    });
  });

  it('categoryTop include league, field, limit ed excludeGK', () => {
    const key = leaguesStatisticsKeys.categoryTop('123', 2026, 'total_goals', 20, false);
    expect(key).toEqual([
      'leagues_statistics',
      'league',
      '123',
      'season',
      2026,
      'mode',
      'players',
      'category',
      'total_goals',
      'limit',
      20,
      'excludeGK',
      false,
      'minMatches',
      5,
      'currentTeamOnly',
      true,
    ]);
  });

  it('teamCategoryTop include la modalità teams e il limite', () => {
    const key = leaguesStatisticsKeys.teamCategoryTop('123', 2026, 'shots', 20);
    expect(key).toEqual([
      'leagues_statistics',
      'league',
      '123',
      'season',
      2026,
      'mode',
      'teams',
      'category',
      'shots',
      'limit',
      20,
    ]);
  });

  it('categoryTop cambia se cambia il campo o excludeGK', () => {
    const a = leaguesStatisticsKeys.categoryTop('L1', 2026, 'rating_avg', 20, false);
    const b = leaguesStatisticsKeys.categoryTop('L1', 2026, 'rating_avg', 20, true);
    const c = leaguesStatisticsKeys.categoryTop('L1', 2026, 'total_assists', 20, false);
    const d = leaguesStatisticsKeys.categoryTop('L1', 2026, 'rating_avg', 20, false, 1, false);
    const e = leaguesStatisticsKeys.categoryTop('L1', 2025, 'rating_avg', 20, false);
    expect(a).not.toEqual(b);
    expect(a).not.toEqual(c);
    expect(a).not.toEqual(d);
    expect(a).not.toEqual(e);
  });
});
