// File: src/modules/leagues/teams/services/fetchNextFixtures.ts
// Descrizione: Prossima partita per ogni squadra della lega (fixtures future, prima per data).
// Responsabilità: Select leggera + mappa teamId -> prossimo impegno per le card directory.
// Utilizzo: alimenta useTeamsDirectory nel tab Squadre.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

const SCOPE = 'leagues.teams.nextFixtures';
const TIMEOUT_MS = 8000;
const EXCLUDED_STATUSES = ['CANCL', 'POSTP'];

const NextFixtureRowSchema = z.object({
  id: z.union([z.number(), z.string()]),
  date: z.string(),
  home_team_id: z.union([z.number(), z.string()]),
  away_team_id: z.union([z.number(), z.string()]),
  home_team: z.object({ name: z.string().nullable().optional() }).nullable().optional(),
  away_team: z.object({ name: z.string().nullable().optional() }).nullable().optional(),
});

export type NextFixture = {
  fixtureId: string;
  date: string;
  isHome: boolean;
  opponentId: string;
  opponentName: string | null;
};

export type NextFixturesMap = Record<string, NextFixture>;

type Row = z.infer<typeof NextFixtureRowSchema>;

// Compute puro: prima fixture (per data) per ogni squadra coinvolta.
export function buildNextFixturesMap(rows: Row[]): NextFixturesMap {
  const sorted = [...rows].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const map: NextFixturesMap = {};
  for (const row of sorted) {
    const homeId = String(row.home_team_id);
    const awayId = String(row.away_team_id);
    if (!map[homeId]) {
      map[homeId] = {
        fixtureId: String(row.id),
        date: row.date,
        isHome: true,
        opponentId: awayId,
        opponentName: row.away_team?.name ?? null,
      };
    }
    if (!map[awayId]) {
      map[awayId] = {
        fixtureId: String(row.id),
        date: row.date,
        isHome: false,
        opponentId: homeId,
        opponentName: row.home_team?.name ?? null,
      };
    }
  }
  return map;
}

type UntypedClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        v: number,
      ) => {
        eq: (
          col: string,
          v: number,
        ) => {
          gt: (
            col: string,
            v: string,
          ) => {
            not: (
              col: string,
              op: string,
              v: string,
            ) => {
              order: (
                col: string,
                opts: { ascending: boolean },
              ) => {
                limit: (n: number) => {
                  abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }>;
                };
              };
            };
          };
        };
      };
    };
  };
};

export async function fetchNextFixtures(
  leagueId: string | number,
  seasonId: string | number | null | undefined,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<NextFixturesMap> {
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = Number(seasonId);
  if (!Number.isFinite(leagueIdNum) || !Number.isFinite(seasonIdNum)) return {};

  const supabase = (client ?? getSupabaseClient()) as unknown as UntypedClient;

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) return {};
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);
  const cleanup = () => {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
  };

  try {
    const { data, error } = await supabase
      .from('fixtures')
      .select(
        'id, date, home_team_id, away_team_id, home_team:teams!home_team_id(name), away_team:teams!away_team_id(name)',
      )
      .eq('league_id', leagueIdNum)
      .eq('season_id', seasonIdNum)
      .gt('date', new Date().toISOString())
      .not('status', 'in', `(${EXCLUDED_STATUSES.join(',')})`)
      .order('date', { ascending: true })
      .limit(80)
      .abortSignal(ac.signal);
    cleanup();
    if (error) throw error;

    const parsed = z.array(NextFixtureRowSchema).safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.ZodInvalid`, { error: parsed.error.message });
      return {};
    }

    const map = buildNextFixturesMap(parsed.data);
    logger.info(`${SCOPE}.Success`, {
      leagueId: leagueIdNum,
      fixtures: parsed.data.length,
      teams: Object.keys(map).length,
    });
    return map;
  } catch (err) {
    cleanup();
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      logger.info(`${SCOPE}.Aborted`, { leagueId: leagueIdNum });
      return {};
    }
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`${SCOPE}.Error`, { leagueId: leagueIdNum, error: msg });
    return {};
  }
}
