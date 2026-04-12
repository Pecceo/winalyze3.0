export type CompetitionPair = {
  leagueId: number;
  seasonId?: number;
};

export type TeamCompetitionOption = {
  leagueId: number;
  leagueName: string;
  seasonId?: number;
  seasonName?: string | null;
  subType?: string | null;
};

export type TeamCompetitionScope = {
  mode: 'single' | 'all';
  pairs: CompetitionPair[];
  cacheKey: string;
};

export type ScopeRowLike = { league_id?: unknown; season_id?: unknown };

function toPositiveNumber(value: unknown): number | null {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function normalizeCompetitionPairs(pairs: CompetitionPair[]): CompetitionPair[] {
  const leagueAny = new Set<number>();
  const seenExact = new Set<string>();
  const normalized: CompetitionPair[] = [];

  for (const pair of pairs) {
    const leagueId = toPositiveNumber(pair.leagueId);
    if (!leagueId) continue;
    const seasonId = toPositiveNumber(pair.seasonId);

    if (!seasonId) {
      if (leagueAny.has(leagueId)) continue;
      leagueAny.add(leagueId);
      normalized.push({ leagueId });
      continue;
    }

    if (leagueAny.has(leagueId)) continue;
    const key = `${leagueId}:${seasonId}`;
    if (seenExact.has(key)) continue;
    seenExact.add(key);
    normalized.push({ leagueId, seasonId });
  }

  return normalized.sort((a, b) => {
    if (a.leagueId !== b.leagueId) return a.leagueId - b.leagueId;
    const as = a.seasonId ?? Number.NEGATIVE_INFINITY;
    const bs = b.seasonId ?? Number.NEGATIVE_INFINITY;
    return as - bs;
  });
}

export function buildCompetitionScopeCacheKey(
  mode: TeamCompetitionScope['mode'],
  pairs: CompetitionPair[],
): string {
  const normalized = normalizeCompetitionPairs(pairs);
  if (!normalized.length) return `${mode}:none`;
  const tokens = normalized.map((pair) => `${pair.leagueId}:${pair.seasonId ?? 'any'}`);
  return `${mode}:${tokens.join('|')}`;
}

export function buildTeamCompetitionScope(params: {
  selectedCompetitionId: number | null;
  options: TeamCompetitionOption[];
}): TeamCompetitionScope {
  const { selectedCompetitionId, options } = params;
  type NormalizedOption = { leagueId: number; seasonId: number | undefined };
  const normalizedOptions = options
    .map((option): NormalizedOption | null => {
      const leagueId = toPositiveNumber(option.leagueId);
      if (!leagueId) return null;
      const seasonId = toPositiveNumber(option.seasonId) ?? undefined;
      return { leagueId, seasonId };
    })
    .filter((value): value is NormalizedOption => value !== null);

  if (selectedCompetitionId !== null) {
    const selected = normalizedOptions.find((opt) => opt.leagueId === selectedCompetitionId);
    if (selected) {
      const pairs = normalizeCompetitionPairs([selected]);
      return {
        mode: 'single',
        pairs,
        cacheKey: buildCompetitionScopeCacheKey('single', pairs),
      };
    }
  }

  // "Tutte le competizioni": manteniamo per default scope per lega (senza stagione)
  // per evitare che dataset con season_id non coerenti vengano esclusi.
  const pairs = normalizeCompetitionPairs(
    normalizedOptions.map((option) => ({ leagueId: option.leagueId })),
  );
  return {
    mode: 'all',
    pairs,
    cacheKey: buildCompetitionScopeCacheKey('all', pairs),
  };
}

export function getCompetitionLeagueIds(scope?: TeamCompetitionScope | null): number[] {
  if (!scope?.pairs?.length) return [];
  const ids = new Set<number>();
  scope.pairs.forEach((pair) => {
    const leagueId = toPositiveNumber(pair.leagueId);
    if (leagueId) ids.add(leagueId);
  });
  return Array.from(ids);
}

export function matchesCompetitionScope(
  row: ScopeRowLike,
  scope?: TeamCompetitionScope | null,
): boolean {
  if (!scope || !scope.pairs.length) return true;

  const rowLeagueId = toPositiveNumber(row.league_id);
  if (!rowLeagueId) return false;
  const rowSeasonId = toPositiveNumber(row.season_id);

  if (scope.mode === 'single') {
    const selected = scope.pairs[0];
    if (!selected) return true;
    if (selected.leagueId !== rowLeagueId) return false;
    if (!selected.seasonId) return true;
    return rowSeasonId === selected.seasonId;
  }

  for (const pair of scope.pairs) {
    if (pair.leagueId !== rowLeagueId) continue;
    if (!pair.seasonId) return true;
    if (rowSeasonId === pair.seasonId) return true;
  }

  return false;
}

export function buildSeasonlessCompetitionScope(
  scope?: TeamCompetitionScope | null,
): TeamCompetitionScope | null {
  if (!scope) return null;
  const pairs = normalizeCompetitionPairs(scope.pairs.map((pair) => ({ leagueId: pair.leagueId })));
  return {
    mode: scope.mode,
    pairs,
    cacheKey: buildCompetitionScopeCacheKey(scope.mode, pairs),
  };
}

export function filterRowsByCompetitionScopeWithFallback<T>(
  rows: T[],
  scope: TeamCompetitionScope | null | undefined,
  toRow: (row: T) => ScopeRowLike,
): {
  rows: T[];
  effectiveScope: TeamCompetitionScope | null | undefined;
  usedSeasonFallback: boolean;
} {
  const scopedRows = rows.filter((row) => matchesCompetitionScope(toRow(row), scope));
  const selectedSeasonId =
    scope?.mode === 'single' ? (toPositiveNumber(scope.pairs[0]?.seasonId) ?? null) : null;

  if (scopedRows.length > 0 || !selectedSeasonId) {
    return { rows: scopedRows, effectiveScope: scope, usedSeasonFallback: false };
  }

  const relaxedScope = buildSeasonlessCompetitionScope(scope);
  const relaxedRows = rows.filter((row) => matchesCompetitionScope(toRow(row), relaxedScope));
  return {
    rows: relaxedRows,
    effectiveScope: relaxedScope,
    usedSeasonFallback: true,
  };
}
