import {
  filterRowsByPlayerCompetitionScopeWithFallback,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

export type SynopsisScopeRow = {
  league_id?: unknown;
  season_id?: unknown;
  matches_played?: unknown;
  [key: string]: unknown;
};

function toFiniteNumber(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toWeight(matchesPlayed: unknown): number {
  const parsed = toFiniteNumber(matchesPlayed);
  return parsed !== null && parsed > 0 ? parsed : 1;
}

export function isTotalStatKey(key: string): boolean {
  return key.startsWith('total_') || key === 'matches_played';
}

export function filterRowsWithOptionalScope<T extends SynopsisScopeRow>(
  rows: T[],
  scope?: PlayerCompetitionScope,
) {
  if (!scope || rows.length === 0) {
    return { rows, effectiveScope: scope, usedSeasonFallback: false } as const;
  }

  const hasScopeColumns = rows.some((row) => {
    const league = Number(row.league_id);
    return Number.isFinite(league) && league > 0;
  });
  if (!hasScopeColumns) {
    return { rows, effectiveScope: scope, usedSeasonFallback: false } as const;
  }

  return filterRowsByPlayerCompetitionScopeWithFallback(rows, scope, (row) => row);
}

export function aggregateRowsByScope<T extends SynopsisScopeRow>(
  rows: T[],
  scope: PlayerCompetitionScope | undefined,
  options?: { sumKey?: (key: string) => boolean },
): T | null {
  const scoped = filterRowsWithOptionalScope(rows, scope);
  const scopedRows = scoped.rows;
  if (!scopedRows.length) return null;

  const sumKey = options?.sumKey ?? isTotalStatKey;
  const keys = new Set<string>();
  scopedRows.forEach((row) => {
    Object.keys(row).forEach((key) => keys.add(key));
  });

  const out: Record<string, unknown> = {};
  const first = scopedRows[0];
  out.player_id = first?.player_id ?? null;

  const selectedPair = scope?.mode === 'single' ? scope.pairs[0] : null;
  out.league_id =
    selectedPair?.leagueId ??
    (Number.isFinite(Number(first?.league_id)) ? Number(first?.league_id) : null);
  out.season_id =
    selectedPair?.seasonId ??
    (Number.isFinite(Number(first?.season_id)) ? Number(first?.season_id) : null);

  const totalMatches = scopedRows.reduce((sum, row) => {
    const matches = toFiniteNumber(row.matches_played);
    return matches !== null && matches > 0 ? sum + matches : sum;
  }, 0);
  if (keys.has('matches_played')) {
    out.matches_played = totalMatches;
  }

  for (const key of keys) {
    if (
      key === 'player_id' ||
      key === 'league_id' ||
      key === 'season_id' ||
      key === 'matches_played'
    ) {
      continue;
    }
    if (sumKey(key)) {
      const sum = scopedRows.reduce((acc, row) => {
        const value = toFiniteNumber(row[key]);
        return value !== null ? acc + value : acc;
      }, 0);
      out[key] = sum;
      continue;
    }

    let numerator = 0;
    let denominator = 0;
    for (const row of scopedRows) {
      const value = toFiniteNumber(row[key]);
      if (value === null) continue;
      const weight = toWeight(row.matches_played);
      numerator += value * weight;
      denominator += weight;
    }
    out[key] = denominator > 0 ? numerator / denominator : null;
  }

  return out as T;
}
