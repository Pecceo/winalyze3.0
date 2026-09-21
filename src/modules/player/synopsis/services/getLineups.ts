// File: src/modules/player/synopsis/services/getLineups.ts
// Descrizione: Recupera le presenze in formazione del giocatore.
// Responsabilità: Leggere lineups, validare per riga con Zod.
// Utilizzo: Usato da usePositionRatings.

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByPlayerCompetitionScopeWithFallback,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';
import { isFinalStatus } from '@/shared/utils/matchStatus';

import { resolveSynopsisSupabaseClient } from './client';
import { LineupRowSchema, type LineupRow } from './schemas';

const SCOPE = 'Player.Synopsis.Lineups';

export async function getLineups(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<LineupRow[]> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (
      fromUntyped('lineups') as {
        select: (cols: string) => {
          eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }>;
        };
      }
    )
      .select(
        `
        fixture_id,
        formation_field,
        team_id,
        type_id,
        fixture:fixtures(
          id,
          date,
          status,
          round,
          home_team_id,
          away_team_id,
          score_home,
          score_away,
          lineups_home,
          lineups_away,
          league_id,
          season_id,
          league:leagues!league_id(id, name, logo),
          home_team:teams!home_team_id(id, name, logo),
          away_team:teams!away_team_id(id, name, logo)
        )
      `,
      )
      .eq('player_id', playerId);

    if (signal?.aborted) {
      return [];
    }

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'lineups' });
        return [];
      }
      throw error;
    }

    const rows = (data ?? []) as unknown[];

    const parsed: LineupRow[] = [];
    for (const row of rows) {
      const res = LineupRowSchema.safeParse(row);
      if (res.success) {
        parsed.push(res.data);
      } else {
        logger.warn(`${SCOPE}.Row.Invalid`, res.error.flatten());
      }
    }

    const finalFixtureRows = parsed.filter((row) => isFinalStatus(row.fixture?.status));

    const scoped = filterRowsByPlayerCompetitionScopeWithFallback(
      finalFixtureRows,
      competitionScope,
      (row) => ({
        league_id: row.fixture?.league_id ?? null,
        season_id: row.fixture?.season_id ?? null,
      }),
    );
    const scopedRows = scoped.rows;

    if (scopedRows.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId });
    } else {
      logger.info(`${SCOPE}.Success`, { playerId, count: scopedRows.length });
    }

    return scopedRows;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return [];
  }
}
