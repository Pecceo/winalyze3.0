export type SynopsisRoleKey = 'GK' | 'DEF' | 'MID' | 'FWD';

const DEF_PATTERNS = ['goalkeeper', 'portiere'];
const BACK_PATTERNS = [
  'defender',
  'difensore',
  'fullback',
  'full-back',
  'center-back',
  'centre-back',
  'back',
];
const MID_PATTERNS = [
  'midfielder',
  'centrocampista',
  'mezzala',
  'regista',
  'playmaker',
  'mediano',
  'trequartista',
];
const FWD_PATTERNS = [
  'attacker',
  'forward',
  'striker',
  'second striker',
  'second-striker',
  'centre-forward',
  'center-forward',
  'attaccante',
  'centravanti',
  'punta',
  'winger',
  'wing',
  'ala',
];

function includesAny(source: string, patterns: string[]) {
  return patterns.some((pattern) => source.includes(pattern));
}

export function normalizeSynopsisRole(positionName?: string | null): SynopsisRoleKey | undefined {
  const normalized = String(positionName ?? '')
    .trim()
    .toLowerCase();
  if (!normalized) return undefined;

  if (includesAny(normalized, DEF_PATTERNS)) return 'GK';
  if (includesAny(normalized, BACK_PATTERNS)) return 'DEF';
  if (includesAny(normalized, MID_PATTERNS)) return 'MID';
  if (includesAny(normalized, FWD_PATTERNS)) return 'FWD';
  return undefined;
}
