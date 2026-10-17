// File: src/modules/leagues/research/utils/pressure.ts
// Descrizione: Indicatore di "pressione" del candidato: combina lunghezza del ritardo
//   (partite senza l'evento) e volume medio della categoria (es. tiri in porta).
// Responsabilità: Fornire un punteggio e un tono relativo tra i candidati della ricerca.

export type PressureTier = 'alta' | 'media' | 'bassa';

// Punteggio: ritardo pesato per il volume medio. Più il giocatore è in ritardo e
// più produce volume, più è "atteso" per l'evento.
export function pressureScore(delayMatches: number, categoryAverage: number | null): number {
  const volume = Math.max(0.1, categoryAverage ?? 0);
  return Math.max(0, delayMatches) * volume;
}

// Tier relativo rispetto al candidato più "caldo" del set corrente.
export function pressureTier(score: number, maxScore: number): PressureTier {
  if (maxScore <= 0) return 'bassa';
  const ratio = score / maxScore;
  if (ratio >= 0.75) return 'alta';
  if (ratio >= 0.5) return 'media';
  return 'bassa';
}

export function maxPressureScore(
  items: ReadonlyArray<{ delayMatches: number; categoryAverage: number | null }>,
): number {
  return items.reduce(
    (max, item) => Math.max(max, pressureScore(item.delayMatches, item.categoryAverage)),
    0,
  );
}
