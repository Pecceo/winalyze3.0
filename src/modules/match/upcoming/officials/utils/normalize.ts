// File: src/modules/match/upcoming/officials/utils/normalize.ts
// Descrizione: Helper per normalizzare ID/stringhe/valori opzionali.
// Responsabilità: Pure utilities di normalizzazione.
// Utilizzo: servizi/hook del modulo officials.
export function toId(x: string | number | null | undefined): string {
  if (x === null || x === undefined) return '';
  return String(x);
}
