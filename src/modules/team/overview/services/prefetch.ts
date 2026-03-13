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
import { getTeamInsights } from './getTeamInsights';
import { getTeamMatches } from './getTeamMatches';
import { queryKeys } from './queryKeys';

const sessionPrefetchAt = new Map<string, number>();

export interface PrefetchTeamOverviewOptions {
  teamId: string;
  teamName?: string | undefined;
  competitionScope?: TeamCompetitionScope;
  matchesLimit?: number;
  staleTimes?: {
    matchesMs?: number;
    nextMatchMs?: number;
    insightsMs?: number;
  };
  cooldownMs?: number;
  force?: boolean;
}

const DEFAULTS = {
  matchesLimit: 10,
  staleTimes: {
    matchesMs: 60 * 1000,
    nextMatchMs: 15 * 1000,
    insightsMs: 5 * 60 * 1000,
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
    matchesMs: opts.staleTimes?.matchesMs ?? DEFAULTS.staleTimes.matchesMs,
    nextMatchMs: opts.staleTimes?.nextMatchMs ?? DEFAULTS.staleTimes.nextMatchMs,
    insightsMs: opts.staleTimes?.insightsMs ?? DEFAULTS.staleTimes.insightsMs,
  } as const;

  sessionPrefetchAt.set(teamId, now);

  await Promise.allSettled([
    queryClient.prefetchQuery({
      queryKey: queryKeys.matches(teamId, scopeKey, matchesLimit),
      queryFn: () => getTeamMatches(teamId, opts.competitionScope, matchesLimit),
      staleTime: st.matchesMs,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.nextMatch(teamId, scopeKey),
      queryFn: () => getNextMatch(teamId),
      staleTime: st.nextMatchMs,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.insights(teamId, scopeKey),
      queryFn: () => getTeamInsights(teamId, opts.teamName, opts.competitionScope),
      staleTime: st.insightsMs,
    }),
  ]);
}
