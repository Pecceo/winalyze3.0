// File: src/modules/leagues/standings/utils/formatters.ts
// Descrizione: Formatter puri per il modulo standings.
// Responsabilità: Formattazioni numeriche/testuali usate nella tabella.
// Utilizzo: formatGoalDifference(n)

export function formatGoalDifference(difference: number): string {
  return difference > 0 ? `+${difference}` : String(difference);
}
