type TranslateFn = (key: string, fallback: string, params?: Record<string, unknown>) => string;

const DOMESTIC_CUP_ROUND_I18N_KEYS: Record<string, string> = {
  'extra preliminary round': 'extraPreliminaryRound',
  'preliminary round': 'preliminaryRound',
  'preliminary round replay': 'preliminaryRoundReplays',
  'preliminary round replays': 'preliminaryRoundReplays',
  '1st round qualifying': 'round1Qualifying',
  '2nd round qualifying': 'round2Qualifying',
  '3rd round qualifying': 'round3Qualifying',
  '4th round qualifying': 'round4Qualifying',
  '5th round qualifying': 'round5Qualifying',
  'first round qualifying': 'round1Qualifying',
  'second round qualifying': 'round2Qualifying',
  'third round qualifying': 'round3Qualifying',
  'fourth round qualifying': 'round4Qualifying',
  'fifth round qualifying': 'round5Qualifying',
  '1st round': 'round1',
  '2nd round': 'round2',
  '3rd round': 'round3',
  '4th round': 'round4',
  '5th round': 'round5',
  'first round': 'round1',
  'second round': 'round2',
  'third round': 'round3',
  'fourth round': 'round4',
  'fifth round': 'round5',
  'round 1': 'round1Generic',
  'round 2': 'round2Generic',
  'round 3': 'round3Generic',
  'round 4': 'round4Generic',
  'round 5': 'round5Generic',
  'round one': 'round1Generic',
  'round two': 'round2Generic',
  'round three': 'round3Generic',
  'round four': 'round4Generic',
  'round five': 'round5Generic',
  '16th final': 'sixteenthFinals',
  '16th finals': 'sixteenthFinals',
  'round of 32': 'sixteenthFinals',
  'round 32': 'sixteenthFinals',
  '8th final': 'eighthFinals',
  '8th finals': 'eighthFinals',
  quarterfinal: 'quarterFinals',
  quarterfinals: 'quarterFinals',
  'quarter final': 'quarterFinals',
  'quarter-finals': 'quarterFinals',
  'quarter finals': 'quarterFinals',
  semifinal: 'semiFinals',
  semifinals: 'semiFinals',
  'semi final': 'semiFinals',
  'semi-finals': 'semiFinals',
  'semi finals': 'semiFinals',
  final: 'final',
  finale: 'final',
};

export function normalizeDomesticCupRoundKey(round: string): string {
  return round
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/[()]/g, ' ')
    .replace(/\bround of 16\b/g, '8th finals')
    .replace(/\s+/g, ' ');
}

export function getDomesticCupRoundI18nKey(round: string): string | null {
  const normalizedKey = normalizeDomesticCupRoundKey(round);
  return DOMESTIC_CUP_ROUND_I18N_KEYS[normalizedKey] ?? null;
}

export function isDomesticCupFinalRound(round?: string | null): boolean {
  if (!round) return false;
  return getDomesticCupRoundI18nKey(round) === 'final';
}

export function formatRoundLabel(
  round: string,
  options: { isDomesticCup?: boolean; translate: TranslateFn },
): string {
  const trimmed = round.trim();
  if (!trimmed) return '';

  if (options.isDomesticCup) {
    const translationKey = getDomesticCupRoundI18nKey(trimmed);
    if (!translationKey) return trimmed;
    return options.translate(`roundNames.${translationKey}`, trimmed);
  }

  return /^\d+$/.test(trimmed)
    ? options.translate('roundNumberLabel', 'Giornata {{round}}', { round: trimmed })
    : trimmed;
}
