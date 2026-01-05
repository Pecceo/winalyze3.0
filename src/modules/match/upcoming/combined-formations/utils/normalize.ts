// File: src/modules/match/upcoming/combined-formations/utils/normalize.ts
// Helper di normalizzazione ID/valori

export function toId(x: string | number | null | undefined): string {
  if (x === null || x === undefined) return '';
  return String(x);
}
