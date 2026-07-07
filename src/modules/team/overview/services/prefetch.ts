// File: src/modules/team/overview/services/prefetch.ts
// Descrizione: Adapter pubblico per prefetch delle query Team Overview.
// Responsabilità: Esporre un'unica API che incapsula query keys e servizi, con guardrail di frequenza.
// Utilizzo: prefetchTeamOverview(queryClient, { teamId, teamName })

// Nota: usiamo una forma minimale per evitare vincoli di tipo con versioni diverse di TanStack Query
type QueryClientLike = {
  prefetchQuery: (opts: {
    queryKey: readonly unknown[];
    queryFn: () => Promise<unknown>;
    staleTime?: number;
  }) => Promise<unknown>;
};

import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { getNextMatch } from './getNextMatch';
import { getTeamOverview } from './getTeamOverview';
import { queryKeys } from './queryKeys';

const sessionPrefetchAt = new Map<string, number>();

export interface PrefetchTeamOverviewOptions {
  teamId: string;
  teamName?: string | undefined;
  competitionScope?: TeamCompetitionScope | undefined;
  matchesLimit?: number;
  staleTimes?: {
    overviewMs?: number;
    matchesMs?: number;
    nextMatchMs?: number;
    insightsMs?: number;
  };
  cooldownMs?: number;
  force?: boolean;
}

const DEFAULTS = {
  matchesLimit: 5,
  staleTimes: {
    overviewMs: 60 * 1000,
    nextMatchMs: 15 * 1000,
  },
  cooldownMs: 5 * 60 * 1000, // evita prefetch ripetuti ad ogni mount
};

export async function prefetchTeamOverview(
  queryClient: QueryClientLike,
  opts: PrefetchTeamOverviewOptions,
): Promise<void> {
  const teamId = opts.teamId;
  if (!teamId) return;
  const now = Date.now();
  const last = sessionPrefetchAt.get(teamId) ?? 0;
  const cooldown = opts.cooldownMs ?? DEFAULTS.cooldownMs;
  if (!opts.force && now - last < cooldown) return;

  const matchesLimit = opts.matchesLimit ?? DEFAULTS.matchesLimit;
  const scopeKey = opts.competitionScope?.cacheKey ?? 'all:none';
  const st = {
    overviewMs:
      opts.staleTimes?.overviewMs ??
      opts.staleTimes?.matchesMs ??
      opts.staleTimes?.insightsMs ??
      DEFAULTS.staleTimes.overviewMs,
    nextMatchMs: opts.staleTimes?.nextMatchMs ?? DEFAULTS.staleTimes.nextMatchMs,
  } as const;

  sessionPrefetchAt.set(teamId, now);

  await Promise.allSettled([
    queryClient.prefetchQuery({
      queryKey: queryKeys.overview(teamId, scopeKey, matchesLimit),
      queryFn: () =>
        getTeamOverview({
          teamId,
          teamName: opts.teamName,
          competitionScope: opts.competitionScope,
          recentMatchLimit: matchesLimit,
        }),
      staleTime: st.overviewMs,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.nextMatch(teamId, scopeKey),
      queryFn: () => getNextMatch(teamId),
      staleTime: st.nextMatchMs,
    }),
  ]);
}
