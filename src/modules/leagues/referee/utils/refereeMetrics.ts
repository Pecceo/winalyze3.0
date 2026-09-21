// File: src/modules/leagues/referee/utils/refereeMetrics.ts
// Descrizione: Modello metriche del tab Arbitri (disciplina + risultati) con valore per arbitro,
//   media di lega, split casa/trasferta e scarto percentuale vs media.
// Responsabilità: Centralizzare accessor/format/tono così UI e ordinamento restano coerenti.

import { rf } from '../i18n/register';
import type { LeagueAverages, Referee, RefereeResults } from '../types';

export type RefereeView = 'discipline' | 'results';
export type RefereeMetricKey = 'fouls' | 'yellow' | 'red' | 'home' | 'draw' | 'away';
export type DeltaTone = 'above' | 'below' | 'equal';

export type RefereeSplit = { home: number; away: number };

export type RefereeMetricDef = {
  key: RefereeMetricKey;
  view: RefereeView;
  title: string;
  getValue: (ref: Referee, results: RefereeResults | undefined) => number;
  getLeagueAvg: (disciplineAvg: LeagueAverages, resultsAvg: RefereeResults) => number;
  getSplit: ((ref: Referee) => RefereeSplit) | null;
  format: (value: number) => string;
};

const EQUAL_THRESHOLD_PCT = 3;

const one = (value: number) => value.toFixed(1);
const two = (value: number) => value.toFixed(2);
const percent = (value: number) => `${Math.round(value)}%`;

type MetricBase = Omit<RefereeMetricDef, 'title'> & { labelKey: string; fallback: string };

const FOULS_BASE: MetricBase = {
  key: 'fouls',
  view: 'discipline',
  labelKey: 'metrics.fouls',
  fallback: 'Falli',
  getValue: (ref) => ref.avgFoulsPerMatch,
  getLeagueAvg: (disc) => disc.fouls,
  getSplit: (ref) => ({ home: ref.foulsHome, away: ref.foulsAway }),
  format: one,
};

const METRIC_BASE: MetricBase[] = [
  FOULS_BASE,
  {
    key: 'yellow',
    view: 'discipline',
    labelKey: 'metrics.yellow',
    fallback: 'Gialli',
    getValue: (ref) => ref.avgYellowCardsPerMatch,
    getLeagueAvg: (disc) => disc.yellowCards,
    getSplit: (ref) => ({ home: ref.yellowHome, away: ref.yellowAway }),
    format: one,
  },
  {
    key: 'red',
    view: 'discipline',
    labelKey: 'metrics.red',
    fallback: 'Rossi',
    getValue: (ref) => ref.avgRedCardsPerMatch,
    getLeagueAvg: (disc) => disc.redCards,
    getSplit: (ref) => ({ home: ref.redHome, away: ref.redAway }),
    format: two,
  },
  {
    key: 'home',
    view: 'results',
    labelKey: 'metrics.home',
    fallback: 'Casa',
    getValue: (_ref, results) => results?.homeWinPct ?? 0,
    getLeagueAvg: (_disc, res) => res.homeWinPct,
    getSplit: null,
    format: percent,
  },
  {
    key: 'draw',
    view: 'results',
    labelKey: 'metrics.draw',
    fallback: 'Pareggio',
    getValue: (_ref, results) => results?.drawPct ?? 0,
    getLeagueAvg: (_disc, res) => res.drawPct,
    getSplit: null,
    format: percent,
  },
  {
    key: 'away',
    view: 'results',
    labelKey: 'metrics.away',
    fallback: 'Trasferta',
    getValue: (_ref, results) => results?.awayWinPct ?? 0,
    getLeagueAvg: (_disc, res) => res.awayWinPct,
    getSplit: null,
    format: percent,
  },
];

function toDef(base: MetricBase): RefereeMetricDef {
  return {
    key: base.key,
    view: base.view,
    title: rf(base.labelKey, base.fallback),
    getValue: base.getValue,
    getLeagueAvg: base.getLeagueAvg,
    getSplit: base.getSplit,
    format: base.format,
  };
}

export const DEFAULT_METRIC_BY_VIEW: Record<RefereeView, RefereeMetricKey> = {
  discipline: 'fouls',
  results: 'draw',
};

export function getRefereeMetrics(view: RefereeView): RefereeMetricDef[] {
  return METRIC_BASE.filter((base) => base.view === view).map(toDef);
}

export function getRefereeMetric(key: RefereeMetricKey): RefereeMetricDef {
  return toDef(METRIC_BASE.find((item) => item.key === key) ?? FOULS_BASE);
}

// Scarto percentuale relativo vs media di lega (arrotondato).
export function computeDeltaPct(value: number, average: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(average) || average === 0) return 0;
  return Math.round(((value - average) / average) * 100);
}

export function deltaTone(value: number, average: number): DeltaTone {
  const delta = computeDeltaPct(value, average);
  if (delta > EQUAL_THRESHOLD_PCT) return 'above';
  if (delta < -EQUAL_THRESHOLD_PCT) return 'below';
  return 'equal';
}
