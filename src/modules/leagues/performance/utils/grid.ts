// File: src/modules/leagues/performance/utils/grid.ts
// Descrizione: Modello della griglia Rendimenti: colonne per categoria (Sintesi/Attacco/Difesa/
//   Disciplina), calcolo del rank per colonna con "tier" heat (verde→rosso) e soglia campione.
// Responsabilità: Fornire le colonne selezionabili, il valore/format per cella e il ranking
//   coerente con la direzione della metrica (più è meglio / meno è meglio).
// Utilizzo: getCategories() per i chip/colonne; computeColumnRanks(rows, column) per l'heat.

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';

import { formatValue } from './format';

// Sotto questa soglia di partite giocate la media è poco affidabile → badge "poche partite".
export const MIN_RELIABLE_MATCHES = 5;

export function isLowSample(row: TeamStats): boolean {
  return toNumber(row.matches_played) < MIN_RELIABLE_MATCHES;
}

function toNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

// Tier di colore in base alla posizione relativa nel campionato (0 = migliore).
export type HeatTier = 'top' | 'high' | 'mid' | 'low' | 'bottom';

export type GridColumn = {
  key: string;
  shortTitle: string;
  title: string;
  getValue: (row: TeamStats) => number;
  format: (value: number) => string;
  higherIsBetter: boolean;
};

export type PerfCategoryKey = 'sintesi' | 'attacco' | 'difesa' | 'disciplina';

export type PerfCategory = {
  key: PerfCategoryKey;
  title: string;
  columns: GridColumn[];
};

type ColumnBase = {
  key: string;
  shortKey: string;
  fallbackShort: string;
  titleKey: string;
  fallbackTitle: string;
  statKey: keyof TeamStats;
  higherIsBetter: boolean;
  percent?: boolean;
};

function toColumn(base: ColumnBase): GridColumn {
  return {
    key: base.key,
    shortTitle: lp(base.shortKey, base.fallbackShort),
    title: lp(base.titleKey, base.fallbackTitle),
    getValue: (row) => toNumber(row[base.statKey]),
    format: base.percent ? (value) => formatValue('percent', value) : (value) => formatValue('number', value),
    higherIsBetter: base.higherIsBetter,
  };
}

// Definizioni colonne (riusate tra categorie: es. Gol fatti in Sintesi e Attacco).
const COL = {
  goalsFor: {
    key: 'goals_for',
    shortKey: 'cols.goalsFor',
    fallbackShort: 'Gol F',
    titleKey: 'columns.goalsFor',
    fallbackTitle: 'Gol fatti',
    statKey: 'avg_goals_for',
    higherIsBetter: true,
  },
  goalsAgainst: {
    key: 'goals_against',
    shortKey: 'cols.goalsAgainst',
    fallbackShort: 'Gol S',
    titleKey: 'columns.goalsAgainst',
    fallbackTitle: 'Gol subiti',
    statKey: 'avg_goals_against',
    higherIsBetter: false,
  },
  shotsFor: {
    key: 'shots_for',
    shortKey: 'cols.shots',
    fallbackShort: 'Tiri',
    titleKey: 'metrics.shots',
    fallbackTitle: 'Tiri',
    statKey: 'avg_shots_for',
    higherIsBetter: true,
  },
  possession: {
    key: 'possession',
    shortKey: 'cols.possession',
    fallbackShort: 'Poss',
    titleKey: 'metrics.possession',
    fallbackTitle: 'Possesso',
    statKey: 'avg_possession',
    higherIsBetter: true,
    percent: true,
  },
  shotsOnTarget: {
    key: 'shots_on_target_for',
    shortKey: 'cols.shotsOnTarget',
    fallbackShort: 'T. porta',
    titleKey: 'metrics.shotsOnTarget',
    fallbackTitle: 'Tiri in porta',
    statKey: 'avg_shots_on_target_for',
    higherIsBetter: true,
  },
  corners: {
    key: 'corners_for',
    shortKey: 'cols.corners',
    fallbackShort: 'Corner',
    titleKey: 'metrics.corners',
    fallbackTitle: 'Corner',
    statKey: 'avg_corners_for',
    higherIsBetter: true,
  },
  shotsAgainst: {
    key: 'shots_against',
    shortKey: 'cols.shotsAgainst',
    fallbackShort: 'Tiri sub.',
    titleKey: 'columns.shotsAgainst',
    fallbackTitle: 'Tiri concessi',
    statKey: 'avg_shots_against',
    higherIsBetter: false,
  },
  saves: {
    key: 'saves_for',
    shortKey: 'cols.saves',
    fallbackShort: 'Parate',
    titleKey: 'metrics.saves',
    fallbackTitle: 'Parate',
    statKey: 'avg_saves_for',
    higherIsBetter: true,
  },
  tackles: {
    key: 'tackles_for',
    shortKey: 'cols.tackles',
    fallbackShort: 'Contr.',
    titleKey: 'metrics.tackles',
    fallbackTitle: 'Contrasti',
    statKey: 'avg_tackles_for',
    higherIsBetter: true,
  },
  fouls: {
    key: 'fouls_for',
    shortKey: 'cols.fouls',
    fallbackShort: 'Falli',
    titleKey: 'metrics.fouls',
    fallbackTitle: 'Falli',
    statKey: 'avg_fouls_for',
    higherIsBetter: false,
  },
  yellow: {
    key: 'yellow_for',
    shortKey: 'cols.yellow',
    fallbackShort: 'Gialli',
    titleKey: 'metrics.yellowCards',
    fallbackTitle: 'Gialli',
    statKey: 'avg_yellow_cards_for',
    higherIsBetter: false,
  },
  red: {
    key: 'red_for',
    shortKey: 'cols.red',
    fallbackShort: 'Rossi',
    titleKey: 'metrics.redCards',
    fallbackTitle: 'Rossi',
    statKey: 'avg_red_cards_for',
    higherIsBetter: false,
  },
  offsides: {
    key: 'offsides_for',
    shortKey: 'cols.offsides',
    fallbackShort: 'F.gioco',
    titleKey: 'metrics.offsides',
    fallbackTitle: 'Fuorigioco',
    statKey: 'avg_offsides_for',
    higherIsBetter: false,
  },
} satisfies Record<string, ColumnBase>;

const CATEGORY_BASE: { key: PerfCategoryKey; titleKey: string; fallback: string; columns: ColumnBase[] }[] = [
  {
    key: 'sintesi',
    titleKey: 'categories.sintesi',
    fallback: 'Sintesi',
    columns: [COL.goalsFor, COL.goalsAgainst, COL.shotsFor, COL.possession],
  },
  {
    key: 'attacco',
    titleKey: 'categories.attacco',
    fallback: 'Attacco',
    columns: [COL.goalsFor, COL.shotsFor, COL.shotsOnTarget, COL.corners],
  },
  {
    key: 'difesa',
    titleKey: 'categories.difesa',
    fallback: 'Difesa',
    columns: [COL.goalsAgainst, COL.shotsAgainst, COL.saves, COL.tackles],
  },
  {
    key: 'disciplina',
    titleKey: 'categories.disciplina',
    fallback: 'Disciplina',
    columns: [COL.fouls, COL.yellow, COL.red, COL.offsides],
  },
];

export function getCategories(): PerfCategory[] {
  return CATEGORY_BASE.map((base) => ({
    key: base.key,
    title: lp(base.titleKey, base.fallback),
    columns: base.columns.map(toColumn),
  }));
}

export function getCategoryByKey(key: PerfCategoryKey): PerfCategory {
  const categories = getCategories();
  return categories.find((category) => category.key === key) ?? categories[0]!;
}

export type ColumnRank = { rank: number; tier: HeatTier; value: number };

function tierForRank(rank: number, total: number): HeatTier {
  if (total <= 1) return 'top';
  const frac = (rank - 1) / (total - 1); // 0 = migliore, 1 = peggiore
  if (frac <= 0.15) return 'top';
  if (frac <= 0.4) return 'high';
  if (frac <= 0.6) return 'mid';
  if (frac <= 0.85) return 'low';
  return 'bottom';
}

// Rank (con pari merito) + tier heat per ogni squadra su una colonna.
export function computeColumnRanks(rows: TeamStats[], column: GridColumn): Map<string, ColumnRank> {
  const map = new Map<string, ColumnRank>();
  const total = rows.length;
  if (total === 0) return map;

  const ordered = [...rows].sort((left, right) => {
    const leftValue = column.getValue(left);
    const rightValue = column.getValue(right);
    return column.higherIsBetter ? rightValue - leftValue : leftValue - rightValue;
  });

  let previousValue: number | null = null;
  let previousRank = 0;
  ordered.forEach((row, index) => {
    const value = column.getValue(row);
    const rank = previousValue !== null && value === previousValue ? previousRank : index + 1;
    previousValue = value;
    previousRank = rank;
    map.set(row.team_id, { rank, tier: tierForRank(rank, total), value });
  });

  return map;
}

// Ordina le squadre per una colonna (best-first di default, invertibile).
export function sortByColumn(rows: TeamStats[], column: GridColumn, bestFirst: boolean): TeamStats[] {
  return [...rows].sort((left, right) => {
    const leftValue = column.getValue(left);
    const rightValue = column.getValue(right);
    if (leftValue === rightValue) {
      const leftName = left.team?.name ?? '';
      const rightName = right.team?.name ?? '';
      return leftName.localeCompare(rightName);
    }
    const better = column.higherIsBetter ? rightValue - leftValue : leftValue - rightValue;
    return bestFirst ? better : -better;
  });
}
