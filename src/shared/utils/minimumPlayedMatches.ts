/**
 * Minimum completed-fixture sample required before exposing volatile statistical insights.
 * Callers must pass a count already derived from the canonical final-fixture contract.
 */
export const MINIMUM_PLAYED_MATCHES = 3;

export function hasMinimumPlayedMatches(matchesPlayed: number | null | undefined): boolean {
  return Number.isFinite(matchesPlayed) && Number(matchesPlayed) >= MINIMUM_PLAYED_MATCHES;
}
