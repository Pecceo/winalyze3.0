// File: src/modules/homepage/account/utils/color.ts
// Descrizione: Helper colore per applicare un alpha a colori hex (#RGB/#RRGGBB) o rgba() del tema.
// Responsabilità: Comporre icon-chip/badge/hero traslucidi guidati dai token.
// Utilizzo: backgroundColor: withAlpha(theme.colors.accent, 0.16)

export function withAlpha(color: string, alpha: number): string {
  if (color.startsWith('#')) {
    const cleaned = color.slice(1);
    const hex =
      cleaned.length === 3
        ? cleaned
            .split('')
            .map((c) => `${c}${c}`)
            .join('')
        : cleaned;
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return color;
  }
  const rgbaMatch = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgbaMatch?.[1]) {
    const [r, g, b] = rgbaMatch[1].split(',').map((part) => part.trim());
    if (!r || !g || !b) return color;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}
