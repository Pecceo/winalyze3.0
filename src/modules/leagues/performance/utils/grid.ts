// File: src/modules/leagues/performance/utils/grid.ts
// Descrizione: Modello della griglia Rendimenti: colonne per categoria (Attacco/Costruzione/
//   Difesa/Disciplina), calcolo del rank per colonna con "tier" heat e label leggibili.
// Responsabilità: Fornire le colonne selezionabili, il valore/format per cella e il ranking
//   coerente con la direzione della metrica (più è meglio / meno è meglio).
// Utilizzo: getCategories() per i chip/colonne; computeColumnRanks(rows, column) per l'heat.

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';

import { formatValue } from './format';

// Tier di colore in base alla posizione relativa nel campionato (0 = migliore).
export type HeatTier = 'top' | 'high' | 'mid' | 'low' | 'bottom';

export type GridColumn = {
  headerTitle: string;
  key: string;
  shortTitle: string;
  title: string;
  getValue: (row: TeamStats) => number | null;
  format: (value: number | null) => string;
  higherIsBetter: boolean;
};

export type PerfCategoryKey = 'attacco' | 'costruzione' | 'difesa' | 'disciplina';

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
  getValue: (row: TeamStats) => number | null;
  higherIsBetter: boolean;
  percent?: boolean;
};

const HEADER_FALLBACKS: Record<string, string> = {
  box_shot_share: 'Tiri\nin area',
  conceded_box_shot_share: 'Tiri avv.\nin area',
  conceded_shot_accuracy: 'Tiri concessi\nin porta',
  cross_accuracy: 'Cross\nprecisi',
  dangerous_attacks: 'Attacchi\npericolosi',
  fouls_committed: 'Falli\ncommessi',
  fouls_drawn: 'Falli\nsubiti',
  interceptions: 'Intercetti',
  pass_accuracy: 'Passaggi\nprecisi',
  passes: 'Passaggi',
  possession: 'Possesso',
  red_cards: 'Cartellini\nrossi',
  save_percentage: 'Parate\n%',
  shot_accuracy: 'Tiri\nprecisi',
  unblocked_shot_share: 'Tiri non\nbloccati',
  yellow_cards: 'Cartellini\ngialli',
};

function toColumn(base: ColumnBase): GridColumn {
  return {
    headerTitle: lp(`headers.${base.key}`, HEADER_FALLBACKS[base.key] ?? base.fallbackTitle),
    key: base.key,
    shortTitle: lp(base.shortKey, base.fallbackShort),
    title: lp(base.titleKey, base.fallbackTitle),
    getValue: base.getValue,
    format: base.percent
      ? (value) => formatValue('percent', value)
      : (value) => formatValue('number', value),
    higherIsBetter: base.higherIsBetter,
  };
}

function optionalNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function ratioPct(numerator: unknown, denominator: unknown): number | null {
  const safeNumerator = optionalNumber(numerator);
  const safeDenominator = optionalNumber(denominator);
  if (safeNumerator === null || safeDenominator === null || safeDenominator <= 0) return null;
  return Math.min(100, Math.max(0, (safeNumerator / safeDenominator) * 100));
}

function rawColumn(
  definition: Omit<ColumnBase, 'getValue'> & { statKey: keyof TeamStats },
): ColumnBase {
  return {
    ...definition,
    getValue: (row) => optionalNumber(row[definition.statKey]),
  };
}

// Performance privilegia qualità/efficienza: i volumi grezzi restano nella tab Statistiche.
const COL = {
  shotAccuracy: {
    key: 'shot_accuracy',
    shortKey: 'cols.shotAccuracy',
    fallbackShort: 'Prec. tiri',
    titleKey: 'columns.shotAccuracy',
    fallbackTitle: 'Precisione tiri',
    getValue: (row: TeamStats) => ratioPct(row.avg_shots_on_target_for, row.avg_shots_for),
    higherIsBetter: true,
    percent: true,
  },
  boxShotShare: {
    key: 'box_shot_share',
    shortKey: 'cols.boxShotShare',
    fallbackShort: 'In area',
    titleKey: 'columns.boxShotShare',
    fallbackTitle: 'Tiri in area',
    getValue: (row: TeamStats) => ratioPct(row.avg_shots_inside_for, row.avg_shots_for),
    higherIsBetter: true,
    percent: true,
  },
  unblockedShotShare: {
    key: 'unblocked_shot_share',
    shortKey: 'cols.unblockedShotShare',
    fallbackShort: 'Non bl.',
    titleKey: 'columns.unblockedShotShare',
    fallbackTitle: 'Tiri non bloccati',
    getValue: (row: TeamStats) =>
      ratioPct(row.avg_shots_for - row.avg_shots_blocked_for, row.avg_shots_for),
    higherIsBetter: true,
    percent: true,
  },
  dangerousAttacks: rawColumn({
    key: 'dangerous_attacks',
    shortKey: 'cols.dangerousAttacks',
    fallbackShort: 'Att. per.',
    titleKey: 'columns.dangerousAttacks',
    fallbackTitle: 'Attacchi pericolosi',
    statKey: 'avg_dangerous_attacks_for',
    higherIsBetter: true,
  }),
  possession: rawColumn({
    key: 'possession',
    shortKey: 'cols.possession',
    fallbackShort: 'Poss.',
    titleKey: 'metrics.possession',
    fallbackTitle: 'Possesso',
    statKey: 'avg_possession',
    higherIsBetter: true,
    percent: true,
  }),
  passes: rawColumn({
    key: 'passes',
    shortKey: 'cols.passes',
    fallbackShort: 'Pass.',
    titleKey: 'columns.passes',
    fallbackTitle: 'Passaggi',
    statKey: 'avg_passes_for',
    higherIsBetter: true,
  }),
  passAccuracy: rawColumn({
    key: 'pass_accuracy',
    shortKey: 'cols.passAccuracy',
    fallbackShort: 'Prec. pass.',
    titleKey: 'columns.passAccuracy',
    fallbackTitle: 'Precisione passaggi',
    statKey: 'pass_accuracy_for_pct',
    higherIsBetter: true,
    percent: true,
  }),
  crossAccuracy: rawColumn({
    key: 'cross_accuracy',
    shortKey: 'cols.crossAccuracy',
    fallbackShort: 'Prec. cross',
    titleKey: 'columns.crossAccuracy',
    fallbackTitle: 'Precisione cross',
    statKey: 'cross_accuracy_for_pct',
    higherIsBetter: true,
    percent: true,
  }),
  concededShotAccuracy: {
    key: 'conceded_shot_accuracy',
    shortKey: 'cols.concededShotAccuracy',
    fallbackShort: 'Prec. conc.',
    titleKey: 'columns.concededShotAccuracy',
    fallbackTitle: 'Precisione tiri concessa',
    getValue: (row: TeamStats) => ratioPct(row.avg_shots_on_target_against, row.avg_shots_against),
    higherIsBetter: false,
    percent: true,
  },
  concededBoxShotShare: {
    key: 'conceded_box_shot_share',
    shortKey: 'cols.concededBoxShotShare',
    fallbackShort: 'Area avv.',
    titleKey: 'columns.concededBoxShotShare',
    fallbackTitle: 'Tiri avversari in area',
    getValue: (row: TeamStats) => ratioPct(row.avg_shots_inside_against, row.avg_shots_against),
    higherIsBetter: false,
    percent: true,
  },
  savePercentage: {
    key: 'save_percentage',
    shortKey: 'cols.savePercentage',
    fallbackShort: '% parate',
    titleKey: 'columns.savePercentage',
    fallbackTitle: 'Percentuale parate',
    getValue: (row: TeamStats) => ratioPct(row.avg_saves_for, row.avg_shots_on_target_against),
    higherIsBetter: true,
    percent: true,
  },
  interceptions: rawColumn({
    key: 'interceptions',
    shortKey: 'cols.interceptions',
    fallbackShort: 'Interc.',
    titleKey: 'columns.interceptions',
    fallbackTitle: 'Intercetti',
    statKey: 'avg_interceptions_for',
    higherIsBetter: true,
  }),
  foulsCommitted: rawColumn({
    key: 'fouls_committed',
    shortKey: 'cols.fouls',
    fallbackShort: 'Falli',
    titleKey: 'metrics.fouls',
    fallbackTitle: 'Falli commessi',
    statKey: 'avg_fouls_for',
    higherIsBetter: false,
  }),
  yellowCards: rawColumn({
    key: 'yellow_cards',
    shortKey: 'cols.yellow',
    fallbackShort: 'Gialli',
    titleKey: 'metrics.yellowCards',
    fallbackTitle: 'Gialli',
    statKey: 'avg_yellow_cards_for',
    higherIsBetter: false,
  }),
  redCards: rawColumn({
    key: 'red_cards',
    shortKey: 'cols.red',
    fallbackShort: 'Rossi',
    titleKey: 'metrics.redCards',
    fallbackTitle: 'Rossi',
    statKey: 'avg_red_cards_for',
    higherIsBetter: false,
  }),
  foulsDrawn: rawColumn({
    key: 'fouls_drawn',
    shortKey: 'cols.foulsDrawn',
    fallbackShort: 'Falli sub.',
    titleKey: 'columns.foulsDrawn',
    fallbackTitle: 'Falli subiti',
    statKey: 'avg_fouls_against',
    higherIsBetter: true,
  }),
} satisfies Record<string, ColumnBase>;

const CATEGORY_BASE: {
  key: PerfCategoryKey;
  titleKey: string;
  fallback: string;
  columns: ColumnBase[];
}[] = [
  {
    key: 'attacco',
    titleKey: 'categories.attacco',
    fallback: 'Attacco',
    columns: [COL.shotAccuracy, COL.boxShotShare, COL.unblockedShotShare, COL.dangerousAttacks],
  },
  {
    key: 'costruzione',
    titleKey: 'categories.costruzione',
    fallback: 'Costruzione',
    columns: [COL.possession, COL.passes, COL.passAccuracy, COL.crossAccuracy],
  },
  {
    key: 'difesa',
    titleKey: 'categories.difesa',
    fallback: 'Difesa',
    columns: [
      COL.concededShotAccuracy,
      COL.concededBoxShotShare,
      COL.savePercentage,
      COL.interceptions,
    ],
  },
  {
    key: 'disciplina',
    titleKey: 'categories.disciplina',
    fallback: 'Disciplina',
    columns: [COL.foulsCommitted, COL.yellowCards, COL.redCards, COL.foulsDrawn],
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
  const available = rows
    .map((row) => ({ row, value: column.getValue(row) }))
    .filter((item): item is { row: TeamStats; value: number } => item.value !== null);
  const total = available.length;
  if (total === 0) return map;

  const ordered = [...available].sort((left, right) => {
    return column.higherIsBetter ? right.value - left.value : left.value - right.value;
  });

  let previousValue: number | null = null;
  let previousRank = 0;
  ordered.forEach(({ row, value }, index) => {
    const rank = previousValue !== null && value === previousValue ? previousRank : index + 1;
    previousValue = value;
    previousRank = rank;
    map.set(row.team_id, { rank, tier: tierForRank(rank, total), value });
  });

  return map;
}

// Ordina le squadre per una colonna (best-first di default, invertibile).
export function sortByColumn(
  rows: TeamStats[],
  column: GridColumn,
  bestFirst: boolean,
): TeamStats[] {
  return [...rows].sort((left, right) => {
    const leftValue = column.getValue(left);
    const rightValue = column.getValue(right);
    if (leftValue === null && rightValue !== null) return 1;
    if (leftValue !== null && rightValue === null) return -1;
    if (leftValue === null || rightValue === null) {
      const leftName = left.team?.name ?? '';
      const rightName = right.team?.name ?? '';
      return leftName.localeCompare(rightName);
    }
    if (leftValue === rightValue) {
      const leftName = left.team?.name ?? '';
      const rightName = right.team?.name ?? '';
      return leftName.localeCompare(rightName);
    }
    const better = column.higherIsBetter ? rightValue - leftValue : leftValue - rightValue;
    return bestFirst ? better : -better;
  });
}
