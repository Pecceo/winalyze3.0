// File: src/modules/match/upcoming/headtohead/utils/averages.ts
// Descrizione: Medie degli scontri diretti confrontate con la forma recente.
// Responsabilità: Calcolare valore e riferimento per ogni metrica della famiglia scelta.
// Utilizzo: Consumata dalle views per popolare AveragesSection. Funzione pura.

import type { BaselineScope, ConstantFamily, OrientedStatline } from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';

import { orientBaselineMatch } from './baseline';
import { orientMeeting } from './orient';

/** 'count' formatta con toFixed(decimals); 'percent' arrotonda a intero con il segno %. */
export type AverageUnit = 'count' | 'percent';

export type AverageMetric = {
  id: string;
  labelKey: string;
  family: ConstantFamily;
  baselineScope: BaselineScope;
  decimals: number;
  unit: AverageUnit;
  read: (line: OrientedStatline) => number | null;
};

export type AverageComputation = {
  id: string;
  labelKey: string;
  family: ConstantFamily;
  decimals: number;
  unit: AverageUnit;
  /** Media sugli scontri diretti. */
  value: number;
  /** Media di riferimento dalla forma recente. Null se non calcolabile. */
  baseline: number | null;
};

const METRICS: AverageMetric[] = [
  {
    id: 'goals_total',
    labelKey: 'metrics.goalsTotal',
    family: 'classic',
    baselineScope: 'match',
    decimals: 2,
    unit: 'count',
    read: (l) => l.goalsTotal,
  },
  {
    id: 'goals_for',
    labelKey: 'metrics.goalsFor',
    family: 'classic',
    baselineScope: 'home',
    decimals: 2,
    unit: 'count',
    read: (l) => l.goalsFor,
  },
  {
    id: 'goals_against',
    labelKey: 'metrics.goalsAgainst',
    family: 'classic',
    baselineScope: 'home',
    decimals: 2,
    unit: 'count',
    read: (l) => l.goalsAgainst,
  },
  {
    id: 'ht_goals_total',
    labelKey: 'metrics.htGoalsTotal',
    family: 'classic',
    baselineScope: 'match',
    decimals: 2,
    unit: 'count',
    read: (l) => l.htGoalsTotal,
  },
  {
    id: 'over_2_5_rate',
    labelKey: 'metrics.over25Rate',
    family: 'classic',
    baselineScope: 'match',
    decimals: 0,
    unit: 'percent',
    read: (l) => (l.goalsTotal > 2.5 ? 1 : 0),
  },
  {
    id: 'btts_rate',
    labelKey: 'metrics.bttsRate',
    family: 'classic',
    baselineScope: 'match',
    decimals: 0,
    unit: 'percent',
    read: (l) => (l.goalsFor > 0 && l.goalsAgainst > 0 ? 1 : 0),
  },
  {
    id: 'corners_total',
    labelKey: 'metrics.cornersTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    unit: 'count',
    read: (l) => l.cornersTotal,
  },
  {
    id: 'corners_for',
    labelKey: 'metrics.cornersFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.cornersFor,
  },
  {
    id: 'shots_for',
    labelKey: 'metrics.shotsFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.shotsFor,
  },
  {
    id: 'shots_against',
    labelKey: 'metrics.shotsAgainst',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.shotsAgainst,
  },
  {
    id: 'sot_for',
    labelKey: 'metrics.shotsOnTargetFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.shotsOnTargetFor,
  },
  {
    id: 'sot_against',
    labelKey: 'metrics.shotsOnTargetAgainst',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.shotsOnTargetAgainst,
  },
  {
    id: 'possession_for',
    labelKey: 'metrics.possessionFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 0,
    unit: 'count',
    read: (l) => l.possessionFor,
  },
  {
    id: 'offsides_for',
    labelKey: 'metrics.offsidesFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.offsidesFor,
  },
  {
    id: 'offsides_against',
    labelKey: 'metrics.offsidesAgainst',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.offsidesAgainst,
  },
  {
    id: 'fouls_total',
    labelKey: 'metrics.foulsTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    unit: 'count',
    read: (l) => l.foulsTotal,
  },
  {
    id: 'saves_for',
    labelKey: 'metrics.savesFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.savesFor,
  },
  {
    id: 'saves_against',
    labelKey: 'metrics.savesAgainst',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.savesAgainst,
  },
  {
    id: 'tackles_for',
    labelKey: 'metrics.tacklesFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.tacklesFor,
  },
  {
    id: 'tackles_against',
    labelKey: 'metrics.tacklesAgainst',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.tacklesAgainst,
  },
  {
    id: 'cards_total',
    labelKey: 'metrics.cardsTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    unit: 'count',
    read: (l) => l.cardsTotal,
  },
  {
    id: 'red_cards_total',
    labelKey: 'metrics.redCardsTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    unit: 'count',
    read: (l) => l.redCardsTotal,
  },
  {
    id: 'big_chances_for',
    labelKey: 'metrics.bigChancesFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.bigChancesFor,
  },
  {
    id: 'dangerous_attacks_for',
    labelKey: 'metrics.dangerousAttacksFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    unit: 'count',
    read: (l) => l.dangerousAttacksFor,
  },
];

const meanOf = (
  lines: OrientedStatline[],
  read: (line: OrientedStatline) => number | null,
): number | null => {
  const values = lines
    .map(read)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  if (values.length === 0) return null;
  return values.reduce((acc, value) => acc + value, 0) / values.length;
};

export function computeAverages(
  model: HeadToHeadModel,
  family: ConstantFamily,
): AverageComputation[] {
  const meetings = model.meetings.map((meeting) => orientMeeting(meeting, model.orientation));
  const homeLines = model.homeBaseline.map(orientBaselineMatch);
  const awayLines = model.awayBaseline.map(orientBaselineMatch);

  const rows: AverageComputation[] = [];

  for (const metric of METRICS) {
    if (metric.family !== family) continue;

    const value = meanOf(meetings, metric.read);
    if (value === null) continue;

    const homeMean = meanOf(homeLines, metric.read);
    const awayMean = meanOf(awayLines, metric.read);

    let baseline: number | null;
    if (metric.baselineScope === 'home') baseline = homeMean;
    else if (metric.baselineScope === 'away') baseline = awayMean;
    else {
      const parts = [homeMean, awayMean].filter((part): part is number => part !== null);
      baseline =
        parts.length === 0 ? null : parts.reduce((acc, part) => acc + part, 0) / parts.length;
    }

    rows.push({
      id: metric.id,
      labelKey: metric.labelKey,
      family: metric.family,
      decimals: metric.decimals,
      unit: metric.unit,
      value,
      baseline,
    });
  }

  return rows;
}
