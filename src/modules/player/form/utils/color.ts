// File: src/modules/player/form/utils/color.ts
// Descrizione: Helper colore locale per comporre fill/border traslucidi con i token tema.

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
