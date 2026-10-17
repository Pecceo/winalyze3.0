// File: src/modules/leagues/referee/utils/sorting.ts
// Descrizione: Ordinamento del ranking arbitri per metrica attiva.
// Responsabilità: Ordinare la lista in base alla metrica selezionata (chip) e alla direzione.
// Utilizzo: sortRefereesByMetric(referees, metricKey, direction, resultsByReferee).

import type { Referee, RefereeResultsMap, SortDirection } from '../types';

import { getRefereeMetric, type RefereeMetricKey } from './refereeMetrics';

export function sortRefereesByMetric(
  referees: Referee[],
  metricKey: RefereeMetricKey,
  direction: SortDirection,
  resultsByReferee?: RefereeResultsMap,
): Referee[] {
  if (!referees.length) return [];
  const metric = getRefereeMetric(metricKey);
  return [...referees].sort((a, b) => {
    const av = metric.getValue(a, resultsByReferee?.[a.id]);
    const bv = metric.getValue(b, resultsByReferee?.[b.id]);
    if (av === bv) return a.name.localeCompare(b.name);
    return direction === 'asc' ? av - bv : bv - av;
  });
}
