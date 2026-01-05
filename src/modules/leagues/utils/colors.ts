// File: src/modules/leagues/utils/colors.ts
// Description: Color helpers for leagues modules.

export const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const [, rHex, gHex, bHex] = match;
  if (!rHex || !gHex || !bHex) return hex;
  const r = parseInt(rHex, 16);
  const g = parseInt(gHex, 16);
  const b = parseInt(bHex, 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};
