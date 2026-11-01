const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN', 'FTP']);
const PRE_MATCH_STATUSES = new Set(['NS', 'TBD', 'SCHEDULED', 'NOT_STARTED']);
const LIVE_STATUSES = new Set(['1ST', '2ND', 'HT', 'ET', 'LIVE', 'BREAK', 'INT']);
const ANOMALOUS_STATUSES = new Set([
  'ABAN',
  'ABANDONED',
  'AWARDED',
  'CANCL',
  'CANCELLED',
  'POST',
  'POSTPONED',
  'SUSPENDED',
  'UNKNOWN',
]);

export type MatchPhase = 'anomalous' | 'completed' | 'live' | 'pre_match' | 'unknown';

export function normalizeMatchStatus(status: unknown): string {
  return String(status ?? '')
    .trim()
    .toUpperCase();
}

export function isFinalStatus(status: unknown): boolean {
  const normalized = normalizeMatchStatus(status);
  return Boolean(normalized && (FINAL_STATUSES.has(normalized) || normalized.startsWith('FT')));
}

/**
 * Product-facing status classification. Live transport/freshness is deliberately
 * not inferred here: D-04 owns that separate contract.
 */
export function getMatchPhase(status: unknown): MatchPhase {
  const normalized = normalizeMatchStatus(status);
  if (isFinalStatus(normalized)) return 'completed';
  if (ANOMALOUS_STATUSES.has(normalized)) return 'anomalous';
  if (LIVE_STATUSES.has(normalized)) return 'live';
  if (PRE_MATCH_STATUSES.has(normalized)) return 'pre_match';
  return 'unknown';
}
