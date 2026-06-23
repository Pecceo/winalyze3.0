// File: src/modules/player/statistics/utils/color.ts
// Descrizione: Helper colore per applicare un alpha a colori hex (#RRGGBB) o rgba() del tema.
// Responsabilità: Centralizzare la composizione di fill/border traslucidi guidati dai token.
// Utilizzo: Scoreboard, card, badge e barre del modulo statistics.

export function withAlpha(color: string, alpha: number): string {
  const hex = color.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const rgbaMatch = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgbaMatch?.[1]) {
    const [r, g, b] = rgbaMatch[1].split(',').map((part) => part.trim());
    if (!r || !g || !b) return color;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}
