// File: src/modules/leagues/referee/utils/sorting.ts
// Descrizione: Funzioni di ordinamento per la tab Arbitri.
// Responsabilità: Ordinare la lista a seconda della colonna e direzione selezionata.
// Utilizzo: sortReferees(referees, column, direction).

// Import componenti/moduli interni
import type { Referee, RefereeResultsMap, SortColumn, SortDirection } from '../types';

export function sortReferees(
  referees: Referee[],
  column: SortColumn,
  direction: SortDirection,
  resultsByReferee?: RefereeResultsMap,
): Referee[] {
  if (!referees.length) return [];
  const isResultsColumn =
    column === 'homeWinPct' || column === 'drawPct' || column === 'awayWinPct';
  const sorted = [...referees].sort((a, b) => {
    const av = isResultsColumn
      ? Number(resultsByReferee?.[a.id]?.[column] ?? 0)
      : Number(a[column] ?? 0);
    const bv = isResultsColumn
      ? Number(resultsByReferee?.[b.id]?.[column] ?? 0)
      : Number(b[column] ?? 0);
    if (av === bv) {
      return a.name.localeCompare(b.name);
    }
    return direction === 'asc' ? av - bv : bv - av;
  });
  return sorted;
}
