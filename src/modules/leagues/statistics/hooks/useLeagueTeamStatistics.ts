import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { track } from '@/core/analytics';

import { ls } from '../i18n/register';
import {
  fetchStandingsByLeague,
  fetchTeamCrossAveragesByLeague,
  fetchTeamPerformanceByLeague,
  type StatisticsPerformanceTeamStats as PerformanceTeamStats,
  type StatisticsStanding as Standing,
  type TeamCrossAverage,
} from '../services/queries';
import { leaguesStatisticsKeys } from '../services/queryKeys';
import type { TeamCategory, TeamCategoryField, TeamStat } from '../services/schemas';

const TEAM_CATEGORY_BASE: Array<Omit<TeamCategory, 'title'>> = [
  { field: 'best_attack' },
  { field: 'best_defense' },
  { field: 'shots' },
  { field: 'shots_on_target' },
  { field: 'crosses' },
  { field: 'corners' },
  { field: 'tackles' },
  { field: 'fouls' },
  { field: 'yellow_cards' },
  { field: 'red_cards' },
];

const TEAM_CATEGORY_FALLBACKS: Record<TeamCategoryField, string> = {
  best_attack: 'Miglior Attacco',
  best_defense: 'Miglior Difesa',
  shots: 'Tiri',
  shots_on_target: 'Tiri in Porta',
  crosses: 'Cross',
  corners: "Calci d'Angolo",
  tackles: 'Contrasti',
  fouls: 'Falli',
  yellow_cards: 'Cartellini Gialli',
  red_cards: 'Cartellini Rossi',
};

const STANDINGS_FIELDS: TeamCategoryField[] = ['best_attack', 'best_defense'];
const PERFORMANCE_FIELDS: TeamCategoryField[] = [
  'shots',
  'shots_on_target',
  'corners',
  'tackles',
  'fouls',
  'yellow_cards',
  'red_cards',
];
const CROSS_FIELD: TeamCategoryField = 'crosses';

type TeamTopMap = Partial<Record<TeamCategoryField, TeamStat[]>>;
type LeagueTeamStatisticsStatus = 'success' | 'partial-error' | 'full-error';
type TeamMeta = { id: string; logo: string; name: string };

type LeagueTeamStatisticsQueryData = {
  failed: TeamCategoryField[];
  full: Record<TeamCategoryField, TeamStat[]>;
  map: TeamTopMap;
};

function createEmptyQueryData(): LeagueTeamStatisticsQueryData {
  return {
    map: {},
    full: {} as Record<TeamCategoryField, TeamStat[]>,
    failed: [],
  };
}

function normalizeError(error: unknown, fallback: string): Error {
  if (error instanceof Error && error.message) return error;
  if (typeof error === 'string' && error) return new Error(error);
  return new Error(fallback);
}

function createFallbackLogo(seed: string) {
  return `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(seed)}`;
}

function createUnknownTeamMeta(teamId: string): TeamMeta {
  const name = `${ls('unknownTeam', 'Squadra Sconosciuta')} ${teamId}`;
  return {
    id: teamId,
    logo: createFallbackLogo(teamId),
    name,
  };
}

function sanitizeTeamMeta(partial: {
  id: string;
  logo?: string | null;
  name?: string | null;
}): TeamMeta {
  const id = String(partial.id);
  const name = partial.name?.trim() || `${ls('unknownTeam', 'Squadra Sconosciuta')} ${id}`;
  return {
    id,
    logo: partial.logo?.trim() || createFallbackLogo(name),
    name,
  };
}

function sortTeamStats(items: TeamStat[], direction: 'asc' | 'desc' = 'desc'): TeamStat[] {
  return [...items].sort((a, b) => {
    if (a.value === b.value) {
      return a.name.localeCompare(b.name, 'it', { sensitivity: 'base' });
    }
    return direction === 'asc' ? a.value - b.value : b.value - a.value;
  });
}

function buildStandingsMeta(standings: Standing[]): Map<string, TeamMeta> {
  const map = new Map<string, TeamMeta>();
  standings.forEach((row) => {
    const teamId = String(row.team?.id ?? row.team_id);
    map.set(
      teamId,
      sanitizeTeamMeta({
        id: teamId,
        logo: row.team?.logo ?? null,
        name: row.team?.name ?? null,
      }),
    );
  });
  return map;
}

function buildPerformanceMeta(rows: PerformanceTeamStats[]): Map<string, TeamMeta> {
  const map = new Map<string, TeamMeta>();
  rows.forEach((row) => {
    const teamId = String(row.team?.id ?? row.team_id);
    map.set(
      teamId,
      sanitizeTeamMeta({
        id: teamId,
        logo: row.team?.logo ?? null,
        name: row.team?.name ?? null,
      }),
    );
  });
  return map;
}

function mergeTeamMeta(target: Map<string, TeamMeta>, source: Map<string, TeamMeta>) {
  source.forEach((value, key) => {
    if (!target.has(key)) target.set(key, value);
  });
}

function buildStandingsCategories(
  standings: Standing[],
): Partial<Record<TeamCategoryField, TeamStat[]>> {
  const metaById = buildStandingsMeta(standings);
  const attack = standings
    .map((row) => {
      const teamId = String(row.team?.id ?? row.team_id);
      const meta = metaById.get(teamId) ?? createUnknownTeamMeta(teamId);
      return { ...meta, value: row.goals_for };
    })
    .filter((row) => Number.isFinite(row.value));
  const defense = standings
    .map((row) => {
      const teamId = String(row.team?.id ?? row.team_id);
      const meta = metaById.get(teamId) ?? createUnknownTeamMeta(teamId);
      return { ...meta, value: row.goals_against };
    })
    .filter((row) => Number.isFinite(row.value));

  return {
    best_attack: sortTeamStats(attack, 'desc'),
    best_defense: sortTeamStats(defense, 'asc'),
  };
}

function buildPerformanceCategories(
  rows: PerformanceTeamStats[],
): Partial<Record<TeamCategoryField, TeamStat[]>> {
  const metaById = buildPerformanceMeta(rows);

  const buildCategory = (getter: (row: PerformanceTeamStats) => number): TeamStat[] =>
    sortTeamStats(
      rows
        .map((row) => {
          const teamId = String(row.team?.id ?? row.team_id);
          const meta = metaById.get(teamId) ?? createUnknownTeamMeta(teamId);
          return {
            ...meta,
            value: getter(row),
          };
        })
        .filter((row) => Number.isFinite(row.value)),
      'desc',
    );

  return {
    corners: buildCategory((row) => row.avg_corners_for),
    fouls: buildCategory((row) => row.avg_fouls_for),
    red_cards: buildCategory((row) => row.avg_red_cards_for),
    shots: buildCategory((row) => row.avg_shots_for),
    shots_on_target: buildCategory((row) => row.avg_shots_on_target_for),
    tackles: buildCategory((row) => row.avg_tackles_for),
    yellow_cards: buildCategory((row) => row.avg_yellow_cards_for),
  };
}

function buildCrossCategory(
  crossAverages: TeamCrossAverage[],
  teamMetaById: Map<string, TeamMeta>,
): TeamStat[] {
  return sortTeamStats(
    crossAverages.map((row) => {
      const rpcMeta = row.teamName?.trim()
        ? sanitizeTeamMeta({
            id: row.teamId,
            logo: row.teamLogo ?? null,
            name: row.teamName,
          })
        : null;
      const meta = teamMetaById.get(row.teamId) ?? rpcMeta ?? createUnknownTeamMeta(row.teamId);
      return {
        ...meta,
        value: row.value,
      };
    }),
    'desc',
  );
}

function extractTeamMetaFromFull(full: Record<TeamCategoryField, TeamStat[]> | undefined) {
  const metaById = new Map<string, TeamMeta>();
  if (!full) return metaById;

  Object.values(full).forEach((list) => {
    list?.forEach((item) => {
      metaById.set(item.id, sanitizeTeamMeta(item));
    });
  });

  return metaById;
}

function cacheCategoryLists(
  qc: ReturnType<typeof useQueryClient>,
  leagueId: string,
  seasonId: string | number | null,
  full: Partial<Record<TeamCategoryField, TeamStat[]>>,
) {
  TEAM_CATEGORY_BASE.forEach((category) => {
    const list = (full[category.field] ?? []).slice(0, 20);
    qc.setQueryData(leaguesStatisticsKeys.teamCategoryTop(leagueId, seasonId, category.field, 20), {
      list,
    });
  });
}

export function getTeamCategories(): TeamCategory[] {
  return TEAM_CATEGORY_BASE.map((base) => ({
    ...base,
    title: ls(`fields.${base.field}`, TEAM_CATEGORY_FALLBACKS[base.field]),
  }));
}

const EMPTY_FAILED_CATEGORIES: TeamCategoryField[] = [];

export function useLeagueTeamStatistics(
  leagueId: string,
  options?: { enabled?: boolean; seasonId?: string | number | null },
) {
  const categories = getTeamCategories();
  const qc = useQueryClient();
  const startedRef = useRef<number>(0);
  const isEnabled = options?.enabled ?? Boolean(leagueId);
  const seasonId = options?.seasonId ?? null;
  const mainKey = useMemo(
    () => leaguesStatisticsKeys.teamsDataset(leagueId, seasonId),
    [leagueId, seasonId],
  );

  const { data, isLoading, isError, refetch, error } = useQuery<
    LeagueTeamStatisticsQueryData,
    Error
  >({
    enabled: isEnabled,
    staleTime: 30 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryKey: mainKey,
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      startedRef.current = Date.now();
      const failed = new Set<TeamCategoryField>();
      const full: Partial<Record<TeamCategoryField, TeamStat[]>> = {};
      const teamMetaById = new Map<string, TeamMeta>();

      const [standingsResult, performanceResult] = await Promise.allSettled([
        fetchStandingsByLeague({ leagueId, seasonId, ...(signal ? { signal } : {}) }),
        fetchTeamPerformanceByLeague({ leagueId, seasonId, ...(signal ? { signal } : {}) }),
      ]);

      if (standingsResult.status === 'fulfilled') {
        mergeTeamMeta(teamMetaById, buildStandingsMeta(standingsResult.value));
        Object.assign(full, buildStandingsCategories(standingsResult.value));
      } else {
        STANDINGS_FIELDS.forEach((field) => {
          failed.add(field);
          full[field] = [];
        });
      }

      if (performanceResult.status === 'fulfilled') {
        mergeTeamMeta(teamMetaById, buildPerformanceMeta(performanceResult.value));
        Object.assign(full, buildPerformanceCategories(performanceResult.value));
      } else {
        PERFORMANCE_FIELDS.forEach((field) => {
          failed.add(field);
          full[field] = [];
        });
      }

      try {
        const crossAverages = await fetchTeamCrossAveragesByLeague({
          leagueId,
          seasonId,
          ...(signal ? { signal } : {}),
        });
        full[CROSS_FIELD] = buildCrossCategory(crossAverages, teamMetaById);
      } catch {
        failed.add(CROSS_FIELD);
        full[CROSS_FIELD] = [];
      }

      const map: TeamTopMap = {};
      categories.forEach((category) => {
        const list = (full[category.field] ?? []).slice(0, 20);
        full[category.field] = list;
        map[category.field] = list.slice(0, 3);
      });

      cacheCategoryLists(qc, leagueId, seasonId, full);

      return {
        failed: Array.from(failed),
        full: full as Record<TeamCategoryField, TeamStat[]>,
        map,
      };
    },
  });

  const failedCategories = data?.failed ?? EMPTY_FAILED_CATEGORIES;
  const status = useMemo<LeagueTeamStatisticsStatus>(() => {
    if (isError) return 'full-error';
    if (failedCategories.length === categories.length && categories.length > 0) return 'full-error';
    if (failedCategories.length > 0) return 'partial-error';
    return 'success';
  }, [categories.length, failedCategories.length, isError]);

  const fullError = useMemo(() => {
    if (status !== 'full-error') return null;
    return normalizeError(error, ls('error', 'Si è verificato un errore'));
  }, [error, status]);

  const partialError = useMemo(() => {
    if (status !== 'partial-error') return null;
    return new Error(ls('partialError', 'Alcune categorie non sono disponibili al momento'));
  }, [status]);

  useEffect(() => {
    if (!isEnabled || isLoading) return;
    const durationMs = Date.now() - startedRef.current;

    if (status === 'full-error') {
      track('Leagues.Statistics.Fetch.Error', {
        durationMs,
        failedCategories,
        leagueId,
        seasonId,
        message: fullError?.message ?? ls('error', 'Si è verificato un errore'),
        mode: 'teams',
      });
      return;
    }

    if (status === 'partial-error') {
      track('Leagues.Statistics.Fetch.PartialError', {
        durationMs,
        failedCategories,
        leagueId,
        seasonId,
        message:
          partialError?.message ??
          ls('partialError', 'Alcune categorie non sono disponibili al momento'),
        mode: 'teams',
      });
    }

    if (data?.full) {
      const total = Object.values(data.full).reduce((acc, list) => acc + (list?.length ?? 0), 0);
      track(total === 0 ? 'Leagues.Statistics.Fetch.Empty' : 'Leagues.Statistics.Fetch.Success', {
        durationMs,
        failedCategories,
        leagueId,
        seasonId,
        mode: 'teams',
        perCategoryCounts: Object.fromEntries(
          Object.entries(data.full).map(([field, list]) => [field, list.length]),
        ),
        total,
      });
    }
  }, [
    data,
    failedCategories,
    fullError?.message,
    isEnabled,
    isLoading,
    leagueId,
    partialError?.message,
    seasonId,
    status,
  ]);

  const retryCategory = useCallback(
    async (field: TeamCategoryField) => {
      const categoryKey = leaguesStatisticsKeys.teamCategoryTop(leagueId, seasonId, field, 20);

      const applyUpdates = (updates: Partial<Record<TeamCategoryField, TeamStat[]>>) => {
        Object.entries(updates).forEach(([nextField, list]) => {
          qc.setQueryData(
            leaguesStatisticsKeys.teamCategoryTop(
              leagueId,
              seasonId,
              nextField as TeamCategoryField,
              20,
            ),
            { list: (list ?? []).slice(0, 20) },
          );
        });

        qc.setQueryData(
          mainKey,
          (prev: LeagueTeamStatisticsQueryData | undefined): LeagueTeamStatisticsQueryData => {
            const current = prev ?? createEmptyQueryData();
            const full = { ...(current.full ?? {}) };
            const map = { ...(current.map ?? {}) } as TeamTopMap;
            const repairedFields = Object.keys(updates) as TeamCategoryField[];
            const repairedFieldSet = new Set(repairedFields);

            repairedFields.forEach((nextField) => {
              const list = (updates[nextField] ?? []).slice(0, 20);
              full[nextField] = list;
              map[nextField] = list.slice(0, 3);
            });

            const failed = (current.failed ?? []).filter(
              (failedField) => !repairedFieldSet.has(failedField),
            );

            return {
              failed,
              full,
              map,
            };
          },
        );
      };

      try {
        if (STANDINGS_FIELDS.includes(field)) {
          const standings = await fetchStandingsByLeague({ leagueId, seasonId });
          const updates = buildStandingsCategories(standings);
          applyUpdates(updates);
          return;
        }

        if (PERFORMANCE_FIELDS.includes(field)) {
          const performance = await fetchTeamPerformanceByLeague({ leagueId, seasonId });
          const updates = buildPerformanceCategories(performance);
          applyUpdates(updates);
          return;
        }

        const cachedDataset = qc.getQueryData(mainKey) as LeagueTeamStatisticsQueryData | undefined;
        const teamMetaById = extractTeamMetaFromFull(cachedDataset?.full);
        const crossAverages = await fetchTeamCrossAveragesByLeague({ leagueId, seasonId });
        const updates = {
          [CROSS_FIELD]: buildCrossCategory(crossAverages, teamMetaById),
        } as Partial<Record<TeamCategoryField, TeamStat[]>>;
        applyUpdates(updates);
      } catch {
        qc.setQueryData(
          categoryKey,
          (prev: { list?: TeamStat[] } | undefined) => prev ?? { list: [] },
        );
      }
    },
    [leagueId, mainKey, qc, seasonId],
  );

  return {
    data: data?.map ?? ({} as TeamTopMap),
    fullData: data?.full ?? ({} as Record<TeamCategoryField, TeamStat[]>),
    error: fullError,
    failedCategories,
    loading: isLoading,
    partialError,
    rawError: error ?? null,
    refresh: refetch,
    retryCategory,
    status,
  } as const;
}
