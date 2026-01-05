// File: src/modules/match/completed/formations/services/getLineups.ts
// Descrizione: Service per ottenere i lineups con join del player.
// Responsabilità: Query su lineups, join players, validazione Zod, logging.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { LineupRow, type TLineupRow } from './schemas';

const ResponseSchema = z.array(LineupRow);
const SCOPE = 'Match.Completed.Formations.Lineups';

export async function getLineups(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TLineupRow[]> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE', fixtureId });
    return [];
  }

  const fixtureIdNum = Number(fixtureId);
  if (!Number.isFinite(fixtureIdNum)) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'INVALID_FIXTURE_ID', fixtureId });
    return [];
  }

  try {
    let query = supabase
      .from('lineups')
      .select('*, player:players(id, display_name, jersey, image_path)')
      .eq('fixture_id', fixtureIdNum);

    // `abortSignal` accetta solo AbortSignal; quindi applichiamo la chain solo se presente.
    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;

    if (error) throw error;

    const parsed = ResponseSchema.safeParse(data ?? []);
    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        code: 'ZOD_INVALID',
        msg: parsed.error.message,
        fixtureId,
      });
      return [];
    }

    logger.info(parsed.data.length === 0 ? `${SCOPE}.Fetch.Empty` : `${SCOPE}.Fetch.Success`, {
      fixtureId: fixtureIdNum,
      count: parsed.data.length,
    });

    return parsed.data;
  } catch (e) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      msg: String(e),
      fixtureId: fixtureIdNum,
    });
    return [];
  }
}
