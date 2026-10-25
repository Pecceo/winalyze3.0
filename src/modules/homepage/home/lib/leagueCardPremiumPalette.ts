import approved from './a2ApprovedPalettes.json';

export type LeagueCardPalette = {
  gradientStartColor: string;
  gradientEndColor: string;
  logoBackplateColor: string | null;
};

/** Immutable design registry; database labels and assets never come from this file. */
export const A2_APPROVED_GRADIENTS: Readonly<Record<string, LeagueCardPalette>> =
  Object.fromEntries(
    approved.leagues.map((row) => [
      String(row.id),
      Object.freeze({
        gradientStartColor: row.gradient_start_color,
        gradientEndColor: row.gradient_end_color,
        logoBackplateColor: null,
      }),
    ]),
  );

export function normalizeCardHex(input: unknown): string | undefined {
  if (typeof input !== 'string') return undefined;
  const raw = input.trim();
  const hex = raw.startsWith('#') ? raw : `#${raw}`;
  if (!/^#(?:[0-9A-F]{6}|[0-9A-F]{3})$/i.test(hex)) return undefined;
  return (
    hex.length === 4
      ? `#${hex
          .slice(1)
          .split('')
          .map((c) => c + c)
          .join('')}`
      : hex
  ).toUpperCase();
}

const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5]
    .map((offset) =>
      Math.round(
        parseInt(a.slice(offset, offset + 2), 16) * (1 - t) +
          parseInt(b.slice(offset, offset + 2), 16) * t,
      )
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`.toUpperCase();

/** The frozen 30 pairs take precedence until a separately authorized DB rollout.
 * Unknown IDs keep rendering using a complete explicit pair or the legacy color.
 */
export function resolvePremiumLeaguePalette(args: {
  id: string;
  legacyColor?: string;
  gradientStartColor?: string | null;
  gradientEndColor?: string | null;
  logoBackplateColor?: string | null;
}): LeagueCardPalette {
  const known = Object.hasOwn(A2_APPROVED_GRADIENTS, args.id)
    ? A2_APPROVED_GRADIENTS[args.id]
    : undefined;
  if (known) return known;
  const legacy = normalizeCardHex(args.legacyColor) ?? '#253F60';
  const start = normalizeCardHex(args.gradientStartColor);
  const end = normalizeCardHex(args.gradientEndColor);
  return {
    gradientStartColor: start && end ? start : mix(legacy, '#FFFFFF', 0.16),
    gradientEndColor: start && end ? end : mix(legacy, '#051126', 0.46),
    logoBackplateColor: normalizeCardHex(args.logoBackplateColor) ?? null,
  };
}
