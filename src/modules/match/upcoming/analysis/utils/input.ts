// File: src/modules/match/upcoming/analysis/utils/input.ts
// Normalizzazione input linea: intero -> .5; filtro caratteri

export function normalizeLineInput(text: string): string {
  const clean = (text ?? '').replace(/[^0-9.]/g, '');
  if (!clean) return '';
  const [integerPart] = clean.split('.');
  const safeInteger = integerPart && integerPart.length > 0 ? integerPart : '0';
  return `${safeInteger}.5`;
}

export function adjustLineValue(current: string, increment: boolean): string {
  const value = parseFloat(current);
  if (Number.isNaN(value)) return current;
  const next = increment ? value + 1 : value - 1;
  if (next < 0) return current;
  return String(next).includes('.') ? String(next) : `${next}.5`;
}
