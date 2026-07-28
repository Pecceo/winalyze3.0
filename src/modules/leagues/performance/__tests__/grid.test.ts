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
  it('espone le quattro categorie approvate senza gol fatti o subiti', () => {
    expect(getCategories().map((category) => category.key)).toEqual([
      'attacco',
      'costruzione',
      'difesa',
      'disciplina',
    ]);
    expect(
      Object.fromEntries(
        getCategories().map((category) => [
          category.key,
          category.columns.map((column) => column.key),
        ]),
      ),
    ).toEqual({
      attacco: ['shot_accuracy', 'box_shot_share', 'unblocked_shot_share', 'dangerous_attacks'],
      costruzione: ['possession', 'passes', 'pass_accuracy', 'cross_accuracy'],
      difesa: [
        'conceded_shot_accuracy',
        'conceded_box_shot_share',
        'save_percentage',
        'interceptions',
      ],
      disciplina: ['fouls_committed', 'yellow_cards', 'red_cards', 'fouls_drawn'],
    });
    expect(
      getCategories()
        .flatMap((category) => category.columns)
        .some((column) => column.key.includes('goals')),
    ).toBe(false);
  });
});

describe('metriche derivate', () => {
  const row = team({
    avg_shots_for: 10,
    avg_shots_on_target_for: 4,
    avg_shots_inside_for: 6,
    avg_shots_blocked_for: 2,
    avg_shots_against: 8,
    avg_shots_on_target_against: 3,
    avg_shots_inside_against: 5,
    avg_saves_for: 2,
  });

  it('calcola le percentuali di attacco sui volumi coerenti', () => {
    const columns = getCategoryByKey('attacco').columns;
    expect(columns[0]?.getValue(row)).toBeCloseTo(40);
    expect(columns[1]?.getValue(row)).toBeCloseTo(60);
    expect(columns[2]?.getValue(row)).toBeCloseTo(80);
  });

  it('calcola qualità concessa e percentuale parate', () => {
    const columns = getCategoryByKey('difesa').columns;
    expect(columns[0]?.getValue(row)).toBeCloseTo(37.5);
    expect(columns[1]?.getValue(row)).toBeCloseTo(62.5);
    expect(columns[2]?.getValue(row)).toBeCloseTo(66.7, 1);
  });

  it('restituisce null quando il denominatore non è valido', () => {
    const empty = team({
      avg_shots_for: 0,
      avg_shots_against: 0,
      avg_shots_on_target_against: 0,
    });
    expect(getCategoryByKey('attacco').columns[0]?.getValue(empty)).toBeNull();
    expect(getCategoryByKey('difesa').columns[2]?.getValue(empty)).toBeNull();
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
    team({ team_id: 'A', avg_shots_for: 10, avg_shots_on_target_for: 5 }),
    team({ team_id: 'B', avg_shots_for: 10, avg_shots_on_target_for: 3 }),
    team({ team_id: 'C', avg_shots_for: 0, avg_shots_on_target_for: 0 }),
  ];

  it('esclude i valori mancanti dal rank e calcola i tier sui soli disponibili', () => {
    const col = getCategoryByKey('attacco').columns[0]!;
    const ranks = computeColumnRanks(rows, col);
    expect(ranks.get('A')?.rank).toBe(1);
    expect(ranks.get('A')?.tier).toBe('top');
    expect(ranks.get('B')?.rank).toBe(2);
    expect(ranks.has('C')).toBe(false);
  });
});

describe('sortByColumn', () => {
  it('ordina best-first e worst-first lasciando i mancanti sempre in fondo', () => {
    const rows = [
      team({ team_id: 'A', avg_passes_for: 400 }),
      team({ team_id: 'B', avg_passes_for: null }),
      team({ team_id: 'C', avg_passes_for: 300 }),
    ];
    const col = getCategoryByKey('costruzione').columns[1]!;
    expect(sortByColumn(rows, col, true).map((row) => row.team_id)).toEqual(['A', 'C', 'B']);
    expect(sortByColumn(rows, col, false).map((row) => row.team_id)).toEqual(['C', 'A', 'B']);
  });
});
