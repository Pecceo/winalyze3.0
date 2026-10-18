import {
  buildCompetitionScopeCacheKey,
  buildSeasonlessCompetitionScope,
  filterRowsByCompetitionScopeWithFallback,
  getCompetitionLeagueIds,
  matchesCompetitionScope,
  normalizeCompetitionPairs,
  type CompetitionPair,
  type ScopeRowLike,
  type TeamCompetitionOption,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

export type PlayerCompetitionPair = CompetitionPair;
export type PlayerCompetitionOption = TeamCompetitionOption & {
  isCurrentSeason?: boolean | null;
  startingAt?: string | null;
  endingAt?: string | null;
};
export type PlayerCompetitionScope = TeamCompetitionScope;
export type PlayerScopeRowLike = ScopeRowLike;
export type PlayerSeasonOption = {
  key: string;
  label: string;
  seasonId?: number;
  seasonName?: string | null;
  isCurrentSeason: boolean;
  startingAt?: string | null;
  endingAt?: string | null;
};

export type PlayerScopePairPayload = {
  league_id: number;
  season_id: number;
};

export const normalizePlayerCompetitionPairs = normalizeCompetitionPairs;
export const buildPlayerCompetitionScopeCacheKey = buildCompetitionScopeCacheKey;
export const getPlayerCompetitionLeagueIds = getCompetitionLeagueIds;
export const matchesPlayerCompetitionScope = matchesCompetitionScope;
export const buildSeasonlessPlayerCompetitionScope = buildSeasonlessCompetitionScope;

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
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

function compareSeasonOptions(a: PlayerSeasonOption, b: PlayerSeasonOption): number {
  if (a.isCurrentSeason !== b.isCurrentSeason) return a.isCurrentSeason ? -1 : 1;

  const aDate = Math.max(toSortableDate(a.startingAt), toSortableDate(a.endingAt));
  const bDate = Math.max(toSortableDate(b.startingAt), toSortableDate(b.endingAt));
  if (aDate !== bDate) return bDate - aDate;

  const aSeasonId = a.seasonId ?? Number.NEGATIVE_INFINITY;
  const bSeasonId = b.seasonId ?? Number.NEGATIVE_INFINITY;
  if (aSeasonId !== bSeasonId) return bSeasonId - aSeasonId;

  return b.label.localeCompare(a.label);
}

export function getPlayerSeasonKey(option: {
  seasonId?: number | null;
  seasonName?: string | null;
}): string {
  const seasonName = normalizeSeasonName(option.seasonName);
  if (seasonName) return `name:${seasonName.toLowerCase()}`;

  const seasonId = toPositiveInteger(option.seasonId);
  if (seasonId) return `id:${seasonId}`;

  return 'seasonless';
}

function getPlayerSeasonLabel(option: { seasonId?: number | null; seasonName?: string | null }) {
  const seasonName = normalizeSeasonName(option.seasonName);
  if (seasonName) return seasonName;

  const seasonId = toPositiveInteger(option.seasonId);
  if (seasonId) return String(seasonId);

  return 'Tutte le stagioni';
}

function getScopedCompetitionOptions(params: {
  options: PlayerCompetitionOption[];
  selectedCompetitionId: number | null;
}) {
  const selectedLeagueId = toPositiveInteger(params.selectedCompetitionId);
  return params.options.filter((option) => {
    const leagueId = toPositiveInteger(option.leagueId);
    if (!leagueId) return false;
    return !selectedLeagueId || leagueId === selectedLeagueId;
  });
}

export function getPlayerSeasonOptions(params: {
  options: PlayerCompetitionOption[];
  selectedCompetitionId: number | null;
}): PlayerSeasonOption[] {
  const scopedOptions = getScopedCompetitionOptions(params);
  const keyed = scopedOptions.map((option) => ({
    key: getPlayerSeasonKey(option),
    option,
  }));
  const hasSeasonedOptions = keyed.some((item) => item.key !== 'seasonless');
  const buckets = new Map<string, PlayerSeasonOption>();

  for (const item of keyed) {
    if (hasSeasonedOptions && item.key === 'seasonless') continue;

    const seasonId = toPositiveInteger(item.option.seasonId) ?? undefined;
    const next: PlayerSeasonOption = {
      key: item.key,
      label: getPlayerSeasonLabel(item.option),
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

export function resolvePlayerSeasonKey(params: {
  options: PlayerCompetitionOption[];
  selectedCompetitionId: number | null;
  selectedSeasonKey?: string | null;
}): string | null {
  const seasonOptions = getPlayerSeasonOptions(params);
  if (!seasonOptions.length) return null;

  if (
    params.selectedSeasonKey &&
    seasonOptions.some((item) => item.key === params.selectedSeasonKey)
  ) {
    return params.selectedSeasonKey;
  }

  return seasonOptions[0]?.key ?? null;
}

export function buildPlayerCompetitionScope(params: {
  selectedCompetitionId: number | null;
  selectedSeasonKey?: string | null;
  options: PlayerCompetitionOption[];
}): PlayerCompetitionScope {
  const selectedLeagueId = toPositiveInteger(params.selectedCompetitionId);
  const selectedSeasonKey = resolvePlayerSeasonKey(params);
  const scopedOptions = getScopedCompetitionOptions({
    options: params.options,
    selectedCompetitionId: selectedLeagueId,
  });
  const seasonScopedOptions = selectedSeasonKey
    ? scopedOptions.filter((option) => getPlayerSeasonKey(option) === selectedSeasonKey)
    : scopedOptions;

  if (selectedLeagueId) {
    const selected = seasonScopedOptions[0] ?? scopedOptions[0];
    if (selected) {
      const seasonId = toPositiveInteger(selected.seasonId);
      const pairs = normalizeCompetitionPairs([
        seasonId ? { leagueId: selectedLeagueId, seasonId } : { leagueId: selectedLeagueId },
      ]);

      return {
        mode: 'single',
        pairs,
        cacheKey: buildCompetitionScopeCacheKey('single', pairs),
      };
    }
  }

  const optionSource = seasonScopedOptions.length > 0 ? seasonScopedOptions : scopedOptions;
  const pairs = normalizeCompetitionPairs(
    optionSource.map((option) => {
      const leagueId = toPositiveInteger(option.leagueId);
      const seasonId = toPositiveInteger(option.seasonId);
      return seasonId && selectedSeasonKey
        ? { leagueId: leagueId ?? 0, seasonId }
        : { leagueId: leagueId ?? 0 };
    }),
  );

  return {
    mode: 'all',
    pairs,
    cacheKey: buildCompetitionScopeCacheKey('all', pairs),
  };
}

export function buildPlayerScopePairsPayload(
  scope?: PlayerCompetitionScope | null,
): PlayerScopePairPayload[] | null {
  const pairs = normalizeCompetitionPairs(scope?.pairs ?? [])
    .map((pair): PlayerScopePairPayload | null => {
      const leagueId = toPositiveInteger(pair.leagueId);
      const seasonId = toPositiveInteger(pair.seasonId);
      return leagueId && seasonId ? { league_id: leagueId, season_id: seasonId } : null;
    })
    .filter((pair): pair is PlayerScopePairPayload => pair !== null);

  return pairs.length > 0 ? pairs : null;
}

function hasExplicitSeasonScope(scope?: PlayerCompetitionScope | null): boolean {
  return Boolean(scope?.pairs.some((pair) => toPositiveInteger(pair.seasonId)));
}

export function filterRowsByPlayerCompetitionScopeWithFallback<T>(
  rows: T[],
  scope: PlayerCompetitionScope | null | undefined,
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
