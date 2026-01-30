// File: src/modules/match/completed/formations/services/getGoalEvents.ts
// Descrizione: Service per ottenere eventi gol (incluse autoreti e rigori segnati).
// Responsabilità: Query su events, filtro type gol, validazione Zod e logging.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { GoalEventRow, type TGoalEventRow } from './schemas';

const ResponseSchema = z.array(GoalEventRow);
const SCOPE = 'Match.Completed.Formations.Goals';

export async function getGoalEvents(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TGoalEventRow[]> {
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
      .from('events')
      .select('player_id, related_player_id, minute, type')
      .eq('fixture_id', fixtureIdNum)
      .in('type', [14, 15, 16]); // goal, own goal, penalty goal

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
        fixtureId: fixtureIdNum,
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
