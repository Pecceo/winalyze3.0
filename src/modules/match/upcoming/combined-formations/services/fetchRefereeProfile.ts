// File: src/modules/match/upcoming/combined-formations/services/fetchRefereeProfile.ts
// Descrizione: Profilo arbitro del match: anagrafica + medie gialli/falli (scoped lega) + media di lega.
// Responsabilità: Recuperare fixtures.referee_id -> referees + referee_statistics; null se non designato.
// Utilizzo: Query TanStack del modulo Duelli; alimenta RefereeCard e i moltiplicatori del modello.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { RefereeRowSchema, RefereeStatsRowSchema } from './schemas';

const SCOPE = 'Match.PreMatch.Combined.Referee';
const TIMEOUT_MS = 8000;

// Medie di riferimento globali (referee_statistics, pesate per partite dirette) — fallback
// quando non riusciamo a calcolare la media della lega specifica.
export const GLOBAL_MEAN_YELLOWS_PER_MATCH = 4.12;
export const GLOBAL_MEAN_FOULS_PER_MATCH = 24.19;

export type RefereeProfile = {
  refereeId: number;
  name: string;
  imagePath: string | null;
  matchesCount: number;
  yellowsPerMatch: number | null;
  foulsPerMatch: number | null;
  leagueYellowsPerMatch: number;
  leagueFoulsPerMatch: number;
};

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
          abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }>;
        };
        abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }>;
      };
    };
  };
};

function weightedMeans(rows: Array<{ ypm: number | null; fpm: number | null; n: number }>): {
  ypm: number | null;
  fpm: number | null;
} {
  let ySum = 0;
  let yW = 0;
  let fSum = 0;
  let fW = 0;
  for (const r of rows) {
    if (typeof r.ypm === 'number' && Number.isFinite(r.ypm) && r.n > 0) {
      ySum += r.ypm * r.n;
      yW += r.n;
    }
    if (typeof r.fpm === 'number' && Number.isFinite(r.fpm) && r.n > 0) {
      fSum += r.fpm * r.n;
      fW += r.n;
    }
  }
  return { ypm: yW > 0 ? ySum / yW : null, fpm: fW > 0 ? fSum / fW : null };
}

export async function fetchRefereeProfile(
  matchId: string | number,
  leagueId: string | number | null | undefined,
  seasonId: string | number | null | undefined,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<RefereeProfile | null> {
  const fixtureId = Number(matchId);
  if (!Number.isFinite(fixtureId)) return null;

  const supabase = (client ?? getSupabaseClient()) as unknown as UntypedClient;

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) return null;
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);
  const cleanup = () => {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
  };

  try {
    // 1) referee designato per la fixture (con anagrafica joinata)
    const fixtureRes = await supabase
      .from('fixtures')
      .select('referee_id, referee:referees(id, display_name, common_name, name, image_path)')
      .eq('id', fixtureId)
      .abortSignal(ac.signal);
    if (fixtureRes.error) throw fixtureRes.error;
    const fixtureRow = Array.isArray(fixtureRes.data) ? fixtureRes.data[0] : null;
    const rawRefereeId = (fixtureRow as { referee_id?: unknown } | null)?.referee_id;
    const refereeId =
      typeof rawRefereeId === 'number' && Number.isFinite(rawRefereeId) && rawRefereeId > 0
        ? rawRefereeId
        : null;
    if (refereeId === null) {
      cleanup();
      logger.info(`${SCOPE}.NotAssigned`, { matchId: fixtureId });
      return null;
    }
    const refereeParsed = RefereeRowSchema.safeParse(
      (fixtureRow as { referee?: unknown }).referee ?? null,
    );

    // 2) statistiche della lega (tutte le righe league+season: media lega + riga del nostro arbitro)
    const leagueIdNum = Number(leagueId);
    const seasonIdNum = Number(seasonId);
    let statsRows: Array<{
      referee_id: number;
      matches_count: number;
      ypm: number | null;
      fpm: number | null;
    }> = [];
    if (Number.isFinite(leagueIdNum) && Number.isFinite(seasonIdNum)) {
      const statsRes = await supabase
        .from('referee_statistics')
        .select('referee_id, matches_count, avg_yellow_cards_per_match, avg_fouls_per_match')
        .eq('league_id', leagueIdNum)
        .eq('season_id', seasonIdNum)
        .abortSignal(ac.signal);
      if (!statsRes.error && Array.isArray(statsRes.data)) {
        statsRows = statsRes.data
          .map((raw) => RefereeStatsRowSchema.safeParse(raw))
          .filter((p) => p.success)
          .map((p) => ({
            referee_id: p.data.referee_id,
            matches_count: p.data.matches_count,
            ypm: p.data.avg_yellow_cards_per_match,
            fpm: p.data.avg_fouls_per_match,
          }));
      }
    }
    cleanup();

    const leagueMeans = weightedMeans(
      statsRows.map((r) => ({ ypm: r.ypm, fpm: r.fpm, n: r.matches_count })),
    );
    const own = statsRows.filter((r) => r.referee_id === refereeId);
    const ownMeans = weightedMeans(
      own.map((r) => ({ ypm: r.ypm, fpm: r.fpm, n: r.matches_count })),
    );
    const ownMatches = own.reduce((s, r) => s + r.matches_count, 0);

    const name =
      refereeParsed.success && refereeParsed.data
        ? (refereeParsed.data.display_name ??
          refereeParsed.data.common_name ??
          refereeParsed.data.name ??
          '')
        : '';

    const profile: RefereeProfile = {
      refereeId,
      name,
      imagePath: refereeParsed.success ? (refereeParsed.data?.image_path ?? null) : null,
      matchesCount: ownMatches,
      yellowsPerMatch: ownMeans.ypm,
      foulsPerMatch: ownMeans.fpm,
      leagueYellowsPerMatch: leagueMeans.ypm ?? GLOBAL_MEAN_YELLOWS_PER_MATCH,
      leagueFoulsPerMatch: leagueMeans.fpm ?? GLOBAL_MEAN_FOULS_PER_MATCH,
    };
    logger.info(`${SCOPE}.Success`, {
      matchId: fixtureId,
      refereeId,
      matches: ownMatches,
      leagueRows: statsRows.length,
    });
    return profile;
  } catch (err) {
    cleanup();
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      logger.info(`${SCOPE}.Aborted`, { matchId: fixtureId });
      return null;
    }
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`${SCOPE}.Error`, { matchId: fixtureId, error: msg });
    return null;
  }
}
