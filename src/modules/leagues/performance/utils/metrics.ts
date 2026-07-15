// File: src/modules/leagues/performance/utils/metrics.ts
// Descrizione: Definizione delle metriche performance (fatti/subiti/totale) per la vista a barre.
// Responsabilità: Mappare le chiavi TeamStats in metriche selezionabili con formatter.
// Utilizzo: Usato da PerformanceRanking/MetricChips e dallo screen.

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';

import { formatValue } from './format';

export type MetricKey =
  | 'possession'
  | 'shots'
  | 'shots_on_target'
  | 'shots_off'
  | 'shots_inside'
  | 'shots_outside'
  | 'shots_blocked'
  | 'corners'
  | 'fouls'
  | 'offsides'
  | 'saves'
  | 'tackles'
  | 'interceptions'
  | 'yellow_cards'
  | 'red_cards';

export type MetricDef = {
  key: MetricKey;
  title: string;
  forKey: keyof TeamStats;
  againstKey: keyof TeamStats | null;
  format: (value: number) => string;
};

const numberFormat = (value: number) => formatValue('number', value);
const percentFormat = (value: number) => formatValue('percent', value);

type MetricBase = {
  key: MetricKey;
  labelKey: string;
  fallback: string;
  forKey: keyof TeamStats;
  againstKey: keyof TeamStats | null;
  percent?: boolean;
};

const POSSESSION_BASE: MetricBase = {
  key: 'possession',
  labelKey: 'metrics.possession',
  fallback: 'Possesso',
  forKey: 'avg_possession',
  againstKey: null,
  percent: true,
};

const METRIC_BASE: MetricBase[] = [
  POSSESSION_BASE,
  {
    key: 'shots',
    labelKey: 'metrics.shots',
    fallback: 'Tiri',
    forKey: 'avg_shots_for',
    againstKey: 'avg_shots_against',
  },
  {
    key: 'shots_on_target',
    labelKey: 'metrics.shotsOnTarget',
    fallback: 'Tiri in porta',
    forKey: 'avg_shots_on_target_for',
    againstKey: 'avg_shots_on_target_against',
  },
  {
    key: 'shots_off',
    labelKey: 'metrics.shotsOff',
    fallback: 'Tiri fuori',
    forKey: 'avg_shots_off_for',
    againstKey: 'avg_shots_off_against',
  },
  {
    key: 'shots_inside',
    labelKey: 'metrics.shotsInside',
    fallback: 'Tiri in area',
    forKey: 'avg_shots_inside_for',
    againstKey: 'avg_shots_inside_against',
  },
  {
    key: 'shots_outside',
    labelKey: 'metrics.shotsOutside',
    fallback: 'Tiri da fuori',
    forKey: 'avg_shots_outside_for',
    againstKey: 'avg_shots_outside_against',
  },
  {
    key: 'shots_blocked',
    labelKey: 'metrics.shotsBlocked',
    fallback: 'Tiri bloccati',
    forKey: 'avg_shots_blocked_for',
    againstKey: 'avg_shots_blocked_against',
  },
  {
    key: 'corners',
    labelKey: 'metrics.corners',
    fallback: 'Corner',
    forKey: 'avg_corners_for',
    againstKey: 'avg_corners_against',
  },
  {
    key: 'fouls',
    labelKey: 'metrics.fouls',
    fallback: 'Falli',
    forKey: 'avg_fouls_for',
    againstKey: 'avg_fouls_against',
  },
  {
    key: 'offsides',
    labelKey: 'metrics.offsides',
    fallback: 'Fuorigioco',
    forKey: 'avg_offsides_for',
    againstKey: 'avg_offsides_against',
  },
  {
    key: 'saves',
    labelKey: 'metrics.saves',
    fallback: 'Parate',
    forKey: 'avg_saves_for',
    againstKey: 'avg_saves_against',
  },
  {
    key: 'tackles',
    labelKey: 'metrics.tackles',
    fallback: 'Contrasti',
    forKey: 'avg_tackles_for',
    againstKey: 'avg_tackles_against',
  },
  {
    key: 'interceptions',
    labelKey: 'metrics.interceptions',
    fallback: 'Intercetti',
    forKey: 'avg_interceptions_for',
    againstKey: 'avg_interceptions_against',
  },
  {
    key: 'yellow_cards',
    labelKey: 'metrics.yellowCards',
    fallback: 'Gialli',
    forKey: 'avg_yellow_cards_for',
    againstKey: 'avg_yellow_cards_against',
  },
  {
    key: 'red_cards',
    labelKey: 'metrics.redCards',
    fallback: 'Rossi',
    forKey: 'avg_red_cards_for',
    againstKey: 'avg_red_cards_against',
  },
];

function toDef(base: MetricBase): MetricDef {
  return {
    key: base.key,
    title: lp(base.labelKey, base.fallback),
    forKey: base.forKey,
    againstKey: base.againstKey,
    format: base.percent ? percentFormat : numberFormat,
  };
}

export function getMetrics(): MetricDef[] {
  return METRIC_BASE.map(toDef);
}

// Ritorna sempre una MetricDef valida: fallback difensivo su POSSESSION_BASE.
export function getMetricByKey(key: MetricKey): MetricDef {
  return toDef(METRIC_BASE.find((base) => base.key === key) ?? POSSESSION_BASE);
}

export type MetricValues = {
  forValue: number;
  againstValue: number | null;
  total: number;
};

function toNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

// Valori della metrica per una riga squadra: fatti, subiti (se esiste) e totale.
export function getMetricValues(row: TeamStats, def: MetricDef): MetricValues {
  const forValue = toNumber(row[def.forKey]);
  const againstValue = def.againstKey === null ? null : toNumber(row[def.againstKey]);
  return {
    forValue,
    againstValue,
    total: forValue + (againstValue ?? 0),
  };
}
