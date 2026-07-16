// File: src/modules/leagues/performance/__tests__/grid.test.ts
// Descrizione: Test del modello griglia: categorie/colonne, rank+tier heat, soglia campione, sort.

import { RawTeamStatsSchema, adaptTeamStats, type TeamStats } from '../services/schemas';
import {
  computeColumnRanks,
  getCategories,
  getCategoryByKey,
  isLowSample,
  sortByColumn,
} from '../utils/grid';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
  getLocale: () => 'it',
}));

function team(over: Partial<TeamStats>): TeamStats {
  const base = adaptTeamStats(
    RawTeamStatsSchema.parse({ team_id: over.team_id ?? 'x', league_id: 'l' }),
  );
  return { ...base, ...over };
}

describe('getCategories', () => {
  it('espone 4 categorie con le colonne attese per Sintesi', () => {
    expect(getCategories().map((c) => c.key)).toEqual([
      'sintesi',
      'attacco',
      'difesa',
      'disciplina',
    ]);
    expect(getCategoryByKey('sintesi').columns.map((c) => c.key)).toEqual([
      'goals_for',
      'goals_against',
      'shots_for',
      'possession',
    ]);
  });
});

describe('isLowSample', () => {
  it('è vero sotto soglia (5) e falso sopra', () => {
    expect(isLowSample(team({ matches_played: 3 }))).toBe(true);
    expect(isLowSample(team({ matches_played: 10 }))).toBe(false);
  });
});

describe('computeColumnRanks', () => {
  const rows = [
    team({ team_id: 'A', avg_goals_for: 2.5, avg_goals_against: 0.9 }),
    team({ team_id: 'B', avg_goals_for: 1.0, avg_goals_against: 1.5 }),
    team({ team_id: 'C', avg_goals_for: 0.5, avg_goals_against: 2.0 }),
  ];

  it('gol fatti (più è meglio): valore più alto = rank 1 / tier top', () => {
    const col = getCategoryByKey('sintesi').columns[0]!;
    const ranks = computeColumnRanks(rows, col);
    expect(ranks.get('A')?.rank).toBe(1);
    expect(ranks.get('A')?.tier).toBe('top');
    expect(ranks.get('C')?.rank).toBe(3);
    expect(ranks.get('C')?.tier).toBe('bottom');
  });

  it('gol subiti (meno è meglio): valore più basso = rank 1', () => {
    const col = getCategoryByKey('sintesi').columns[1]!;
    const ranks = computeColumnRanks(rows, col);
    expect(ranks.get('A')?.rank).toBe(1);
    expect(ranks.get('C')?.rank).toBe(3);
  });
});

describe('sortByColumn', () => {
  it('ordina best-first e in senso inverso', () => {
    const rows = [
      team({ team_id: 'A', avg_goals_for: 2 }),
      team({ team_id: 'B', avg_goals_for: 3 }),
      team({ team_id: 'C', avg_goals_for: 1 }),
    ];
    const col = getCategoryByKey('sintesi').columns[0]!;
    expect(sortByColumn(rows, col, true).map((r) => r.team_id)).toEqual(['B', 'A', 'C']);
    expect(sortByColumn(rows, col, false).map((r) => r.team_id)).toEqual(['C', 'A', 'B']);
  });
});
