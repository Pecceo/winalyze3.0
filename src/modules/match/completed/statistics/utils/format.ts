// File: src/modules/match/completed/statistics/utils/format.ts
// Descrizione: Funzioni di formattazione numerica.
// Responsabilità: Offrire helper puri per normalizzare numeri e percentuali.
// Utilizzo: Importate da componenti e servizi del modulo.

export function safeNumber(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return fallback;
}

export function formatPercent(n: number): string {
  const clamped = Math.max(0, Math.min(100, n));
  return `${Math.round(clamped)}%`;
}

// Applica un alpha a un colore hex (#RRGGBB) o rgba() del tema; ritorna il colore invariato se non riconosciuto.
export function withAlpha(color: string, alpha: number): string {
  const hex = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color);
  if (hex) {
    return `rgba(${parseInt(hex[1], 16)}, ${parseInt(hex[2], 16)}, ${parseInt(hex[3], 16)}, ${alpha})`;
  }
  const rgba = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgba?.[1]) {
    const [r, g, b] = rgba[1].split(',').map((part) => part.trim());
    if (r && g && b) return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}
