// File: src/shared/theme/color.ts
// Descrizione: Canonical helper colore per applicare un alpha a colori hex (#RGB/#RRGGBB) o rgba() del tema.
// Responsabilità: Comporre fill/track/badge traslucidi guidati dai token. Versione condivisa.
// Utilizzo: backgroundColor: withAlpha(theme.colors.accent, 0.16)

export function withAlpha(color: string, alpha: number): string {
  const cleaned = color.replace('#', '');

  // Handle hex colors (with or without #)
  if (/^[0-9a-fA-F]{3}$/.test(cleaned) || /^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const hex =
      cleaned.length === 3
        ? cleaned
            .split('')
            .map((c) => `${c}${c}`)
            .join('')
        : cleaned;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // Handle rgb/rgba colors
  const rgbaMatch = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgbaMatch?.[1]) {
    const [r, g, b] = rgbaMatch[1].split(',').map((part) => part.trim());
    if (!r || !g || !b) return color;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  return color;
}
