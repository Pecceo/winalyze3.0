// File: src/modules/leagues/referee/utils/sorting.ts
// Descrizione: Funzioni di ordinamento per la tab Arbitri.
// Responsabilità: Ordinare la lista a seconda della colonna e direzione selezionata.
// Utilizzo: sortReferees(referees, column, direction).

// Import componenti/moduli interni
import type { Referee, SortColumn, SortDirection } from '../types';

export function sortReferees(
  referees: Referee[],
  column: SortColumn,
  direction: SortDirection,
): Referee[] {
  if (!referees.length) return [];
  const sorted = [...referees].sort((a, b) => {
    const av = Number(a[column] ?? 0);
    const bv = Number(b[column] ?? 0);
    if (av === bv) {
      return a.name.localeCompare(b.name);
    }
    return direction === 'asc' ? av - bv : bv - av;
  });
  return sorted;
}
