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
  isCurrentSeason?: boolean | null;
  startingAt?: string | null;
  endingAt?: string | null;
};

export type TeamCompetitionScope = {
  mode: 'single' | 'all';
  pairs: CompetitionPair[];
  cacheKey: string;
};

export type ScopeRowLike = { league_id?: unknown; season_id?: unknown };

export type TeamSeasonOption = {
  key: string;
  label: string;
  seasonId?: number;
  seasonName?: string | null;
  isCurrentSeason: boolean;
  startingAt?: string | null;
  endingAt?: string | null;
};

function toPositiveNumber(value: unknown): number | null {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function normalizeSeasonName(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function toSortableDate(value?: string | null): number {
  if (!value) return Number.NEGATIVE_INFINITY;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

function toSortableSeasonLabel(value?: string | null): number {
  const label = normalizeSeasonName(value);
  if (!label) return Number.NEGATIVE_INFINITY;

  const match = /(\d{4})(?:\D+(\d{2,4}))?/.exec(label);
  if (!match) return Number.NEGATIVE_INFINITY;

  const startYear = Number(match[1]);
  const endRaw = match[2];
  if (!Number.isFinite(startYear)) return Number.NEGATIVE_INFINITY;
  if (!endRaw) return startYear;

  const endYear =
    endRaw.length === 2 ? Math.floor(startYear / 100) * 100 + Number(endRaw) : Number(endRaw);

  return Number.isFinite(endYear) ? Math.max(startYear, endYear) : startYear;
}

function compareSeasonOptions(a: TeamSeasonOption, b: TeamSeasonOption): number {
  const aDate = Math.max(toSortableDate(a.startingAt), toSortableDate(a.endingAt));
  const bDate = Math.max(toSortableDate(b.startingAt), toSortableDate(b.endingAt));
  if (aDate !== bDate) return bDate - aDate;

  const aLabelYear = toSortableSeasonLabel(a.label);
  const bLabelYear = toSortableSeasonLabel(b.label);
  if (aLabelYear !== bLabelYear) return bLabelYear - aLabelYear;

  const aSeasonId = a.seasonId ?? Number.NEGATIVE_INFINITY;
  const bSeasonId = b.seasonId ?? Number.NEGATIVE_INFINITY;
  if (aSeasonId !== bSeasonId) return bSeasonId - aSeasonId;

  return b.label.localeCompare(a.label);
}

export function getTeamSeasonKey(option: {
  seasonId?: number | null;
  seasonName?: string | null;
}): string {
  const seasonName = normalizeSeasonName(option.seasonName);
  if (seasonName) return `name:${seasonName.toLowerCase()}`;

  const seasonId = toPositiveNumber(option.seasonId);
  if (seasonId) return `id:${seasonId}`;

  return 'seasonless';
}

function getTeamSeasonLabel(option: { seasonId?: number | null; seasonName?: string | null }) {
  const seasonName = normalizeSeasonName(option.seasonName);
  if (seasonName) return seasonName;

  const seasonId = toPositiveNumber(option.seasonId);
  if (seasonId) return String(seasonId);

  return 'Tutte le stagioni';
}

function getScopedCompetitionOptions(params: {
  options: TeamCompetitionOption[];
  selectedCompetitionId: number | null;
}) {
  const selectedLeagueId = toPositiveNumber(params.selectedCompetitionId);
  return params.options.filter((option) => {
    const leagueId = toPositiveNumber(option.leagueId);
    if (!leagueId) return false;
    return !selectedLeagueId || leagueId === selectedLeagueId;
  });
}

export function getTeamSeasonOptions(params: {
  options: TeamCompetitionOption[];
  selectedCompetitionId: number | null;
}): TeamSeasonOption[] {
  const scopedOptions = getScopedCompetitionOptions(params);
  const keyed = scopedOptions.map((option) => ({
    key: getTeamSeasonKey(option),
    option,
  }));
  const hasSeasonedOptions = keyed.some((item) => item.key !== 'seasonless');
  const buckets = new Map<string, TeamSeasonOption>();

  for (const item of keyed) {
    if (hasSeasonedOptions && item.key === 'seasonless') continue;

    const seasonId = toPositiveNumber(item.option.seasonId) ?? undefined;
    const next: TeamSeasonOption = {
      key: item.key,
      label: getTeamSeasonLabel(item.option),
      ...(seasonId ? { seasonId } : {}),
      seasonName: normalizeSeasonName(item.option.seasonName),
      isCurrentSeason: Boolean(item.option.isCurrentSeason),
      startingAt: item.option.startingAt ?? null,
      endingAt: item.option.endingAt ?? null,
    };

    const current = buckets.get(item.key);
    if (!current || compareSeasonOptions(next, current) < 0) {
      buckets.set(item.key, {
        ...next,
        isCurrentSeason: Boolean(current?.isCurrentSeason || next.isCurrentSeason),
      });
    } else if (next.isCurrentSeason && !current.isCurrentSeason) {
      buckets.set(item.key, { ...current, isCurrentSeason: true });
    }
  }

  return Array.from(buckets.values()).sort(compareSeasonOptions);
}

export function resolveTeamSeasonKey(params: {
  options: TeamCompetitionOption[];
  selectedCompetitionId: number | null;
  selectedSeasonKey?: string | null;
}): string | null {
  const seasonOptions = getTeamSeasonOptions(params);
  if (!seasonOptions.length) return null;

  if (
    params.selectedSeasonKey &&
    seasonOptions.some((item) => item.key === params.selectedSeasonKey)
  ) {
    return params.selectedSeasonKey;
  }

  return seasonOptions[0]?.key ?? null;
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
  selectedSeasonKey?: string | null;
  options: TeamCompetitionOption[];
}): TeamCompetitionScope {
  const { selectedCompetitionId, options } = params;
  const requestedLeagueId = toPositiveNumber(selectedCompetitionId);
  const selectedLeagueId =
    requestedLeagueId && options.some((option) => option.leagueId === requestedLeagueId)
      ? requestedLeagueId
      : null;
  const selectedSeasonKey = resolveTeamSeasonKey({
    ...params,
    selectedCompetitionId: selectedLeagueId,
  });
  type NormalizedOption = CompetitionPair;
  const scopedOptions = getScopedCompetitionOptions({
    options,
    selectedCompetitionId: selectedLeagueId,
  });
  const seasonScopedOptions = selectedSeasonKey
    ? scopedOptions.filter((option) => getTeamSeasonKey(option) === selectedSeasonKey)
    : scopedOptions;
  const normalizedOptions = (seasonScopedOptions.length > 0 ? seasonScopedOptions : scopedOptions)
    .map((option): NormalizedOption | null => {
      const leagueId = toPositiveNumber(option.leagueId);
      if (!leagueId) return null;
      const seasonId = toPositiveNumber(option.seasonId);
      return seasonId ? { leagueId, seasonId } : { leagueId };
    })
    .filter((value): value is NormalizedOption => value !== null);

  if (selectedLeagueId !== null) {
    const selected = normalizedOptions.find((opt) => opt.leagueId === selectedLeagueId);
    if (selected) {
      const pairs = normalizeCompetitionPairs([selected]);
      return {
        mode: 'single',
        pairs,
        cacheKey: buildCompetitionScopeCacheKey('single', pairs),
      };
    }
  }

  const pairs = normalizeCompetitionPairs(normalizedOptions);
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

export function hasExplicitSeasonScope(scope?: TeamCompetitionScope | null): boolean {
  return Boolean(scope?.pairs.some((pair) => toPositiveNumber(pair.seasonId)));
}

export function filterRowsByExactTeamCompetitionScope<T>(
  rows: T[],
  scope: TeamCompetitionScope | null | undefined,
  toRow: (row: T) => ScopeRowLike,
) {
  if (!hasExplicitSeasonScope(scope)) {
    return filterRowsByCompetitionScopeWithFallback(rows, scope, toRow);
  }

  return {
    rows: rows.filter((row) => matchesCompetitionScope(toRow(row), scope)),
    effectiveScope: scope,
    usedSeasonFallback: false,
  };
}

export function buildTeamScopePairsPayload(scope?: TeamCompetitionScope | null) {
  const pairs = normalizeCompetitionPairs(scope?.pairs ?? [])
    .map((pair) => {
      const leagueId = toPositiveNumber(pair.leagueId);
      const seasonId = toPositiveNumber(pair.seasonId);
      return leagueId && seasonId ? { league_id: leagueId, season_id: seasonId } : null;
    })
    .filter((pair): pair is { league_id: number; season_id: number } => pair !== null);

  return pairs.length > 0 ? pairs : null;
}
