// File: src/modules/match/upcoming/officials/services/fetchTeamRosterImportance.ts
// Descrizione: Rosa della squadra + metrica di importanza, per il motore di sostituzione
//   "miglior disponibile". players (position_id/jersey/foto/nome) ⋈ vw_player_importance (minuti).
// Non-bloccante: errore/mancanza -> [].

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { RosterPlayer } from '../utils/substitution';

const SCOPE = 'Match.PreMatch.Officials.RosterImportance';

type SupabaseList = { data: unknown[] | null; error: { code?: string; message?: string } | null };
type ListQuery = {
  select: (cols: string) => ListQuery;
  eq: (col: string, value: number) => ListQuery;
  abortSignal: (s: AbortSignal) => Promise<SupabaseList>;
};

const toFinite = (value: unknown, fallback = 0): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toFiniteId = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

const asString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const s = String(value);
  return s.length > 0 ? s : null;
};

export async function fetchTeamRosterImportance(
  teamId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<RosterPlayer[]> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) return [];
  const teamIdNum = toFiniteId(teamId);
  if (teamIdNum === null) return [];

  const fromList = (table: string): ListQuery =>
    (supabase as unknown as { from: (t: string) => ListQuery }).from(table);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8_000);
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onExternalAbort);
  }

  try {
    const [playersRes, importanceRes] = await Promise.all([
      fromList('players')
        .select('id,position_id,display_name,common_name,name,jersey,image_path')
        .eq('team_id', teamIdNum)
        .abortSignal(controller.signal),
      fromList('vw_player_importance')
        .select('player_id,minutes,apps,goal_involvement')
        .eq('team_id', teamIdNum)
        .abortSignal(controller.signal),
    ]);

    if (playersRes.error) {
      logger.warn(`${SCOPE}.Players.Skip`, { teamId: teamIdNum, code: playersRes.error.code });
      return [];
    }

    const importanceById = new Map<string, number>();
    for (const row of importanceRes.data ?? []) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const pid = asString(r.player_id);
      if (!pid) continue;
      // Importanza = minuti giocati (proxy robusto del peso in rosa), tie-break su goal involvement.
      importanceById.set(pid, toFinite(r.minutes, 0) + toFinite(r.goal_involvement, 0));
    }

    const roster: RosterPlayer[] = [];
    for (const row of playersRes.data ?? []) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const id = asString(r.id);
      if (!id) continue;
      const positionId = toFiniteId(r.position_id as string | number | null | undefined);
      roster.push({
        id,
        positionId,
        name: asString(r.display_name) ?? asString(r.common_name) ?? asString(r.name),
        jersey: (r.jersey as string | number | null | undefined) ?? null,
        photo: asString(r.image_path),
        importance: importanceById.get(id) ?? 0,
      });
    }
    return roster;
  } catch (err) {
    logger.warn(`${SCOPE}.Error`, {
      teamId: teamIdNum,
      message: err instanceof Error ? err.message : String(err),
    });
    return [];
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
}
