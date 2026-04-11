// File: src/modules/team/roster/services/getRoster.ts
// Descrizione: Service per ottenere roster (giocatori + allenatore) da Supabase.
// Responsabilità: Eseguire la query, validare con Zod e restituire fallback vuoto in caso di errore.
// Utilizzo: usato da useRoster e direttamente in test.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { Role, RosterData } from '../types';

import { CoachSchema, RosterResponseSchema, type Coach } from './schemas';

type SupabasePlayerRow = {
  id: string | number;
  display_name?: string | null;
  image_path?: string | null;
  country_id?: number | null;
  jersey?: number | null;
  captain?: boolean | null;
  position_id?: number | null;
};

type SupabaseCountryRow = {
  id: string | number;
  name?: string | null;
  flag_image?: string | null;
};

type SupabasePositionRow = {
  id: string | number;
  name?: string | null;
};

type SupabaseCoachRow = {
  coach?: {
    id: string | number;
    display_name?: string | null;
    name?: string | null;
    common_name?: string | null;
    firstname?: string | null;
    lastname?: string | null;
    image_path?: string | null;
    country?: { name?: string | null; flag_image?: string | null } | null;
  } | null;
};

type QueryResponse = Promise<{
  data: unknown;
  error: { code?: string; message: string } | null;
}>;

export async function getRoster(
  teamId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<RosterData> {
  try {
    // Abort precoce se già cancellato
    if (signal?.aborted) {
      logger.warn('team.roster', 'getRoster:aborted:pre');
      return { players: [], coach: null };
    }
    const numericTeamId = Number(teamId);
    if (!Number.isFinite(numericTeamId)) {
      logger.error('team.roster', 'getRoster:error:invalid-team-id', { teamId });
      return { players: [], coach: null };
    }
    const supabaseClient = (client ?? getSupabaseClient()) as SupabaseClient | null;
    if (!supabaseClient) {
      logger.error('team.roster', 'getRoster:error:missing-supabase');
      track('Team.Roster.Fetch.Error', { reason: 'missing-supabase' });
      return { players: [], coach: null };
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (name: string) => unknown }).from(table);

    const runPlayersQuery = async (): QueryResponse =>
      (
        fromUntyped('players') as {
          select: (sel: string) => {
            eq: (
              col: string,
              val: string | number,
            ) => {
              order: (
                col: string,
                opts: { ascending: boolean },
              ) => {
                limit: (count: number) => QueryResponse;
              };
            };
          };
        }
      )
        .select(
          `
            id, display_name, image_path, jersey, captain,
            country_id, position_id
          `,
        )
        .eq('team_id', numericTeamId)
        .order('position_id', { ascending: true })
        .limit(100);

    const primaryQuery = await runPlayersQuery();

    let data = primaryQuery.data;
    let error = primaryQuery.error;

    if (error?.code === '57014') {
      logger.warn('team.roster', 'getRoster:query:timeout', {
        code: error.code,
        msg: error.message,
      });

      // Retry una sola volta mantenendo lo stesso payload per evitare rendering "parziale".
      const retryQuery = await runPlayersQuery();
      data = retryQuery.data;
      error = retryQuery.error;
    }

    if (signal?.aborted) {
      logger.warn('team.roster', 'getRoster:aborted:mid');
      return { players: [], coach: null };
    }

    if (error) {
      logger.error('team.roster', 'getRoster:error:query', {
        code: error.code,
        msg: error.message,
      });
      track('Team.Roster.Fetch.Error', { code: error.code });
      return { players: [], coach: null };
    }

    // Evita inferenze errate (array) sui join: tipizza esplicitamente le righe
    const rows = (data ?? []) as unknown as SupabasePlayerRow[];
    const countriesById = await fetchCountriesById(supabaseClient, rows);
    const positionsById = await fetchPositionsById(supabaseClient, rows);

    // Normalizza eventuali codici ruolo provenienti dal DB (es. 'F', 'D', 'M', 'GK')
    const normalizeRole = (value: string | null | undefined): Role | null => {
      const v = (value ?? '').toString().trim().toUpperCase();
      switch (v) {
        case 'GK':
        case 'GOALKEEPER':
          return 'Goalkeeper';
        case 'D':
        case 'DEF':
        case 'DEFENDER':
          return 'Defender';
        case 'M':
        case 'MID':
        case 'MIDFIELDER':
          return 'Midfielder';
        case 'F':
        case 'ATT':
        case 'ATTACKER':
          return 'Attacker';
        default:
          return null;
      }
    };

    const parsed = RosterResponseSchema.safeParse(
      rows.map((p) => ({
        id: p.id,
        display_name: p.display_name ?? '',
        image_path: p.image_path ?? null,
        jersey: p.jersey ?? null,
        captain: p.captain ?? null,
        role: normalizeRole(
          toPositiveNumber(p.position_id) !== null
            ? (positionsById.get(toPositiveNumber(p.position_id)!) ?? null)
            : null,
        ),
        country:
          toPositiveNumber(p.country_id) !== null
            ? (countriesById.get(toPositiveNumber(p.country_id)!) ?? null)
            : null,
      })),
    );

    if (!parsed.success) {
      logger.error('team.roster', 'getRoster:error:validation', {
        issues: parsed.error.issues,
      });
      track('Team.Roster.Fetch.Error', { reason: 'validation' });
      return { players: [], coach: null };
    }

    const players = parsed.data;
    if (players.length === 0) {
      track('Team.Roster.Fetch.Empty', { teamId });
    } else {
      track('Team.Roster.Fetch.Success', { teamId, count: players.length });
    }

    const coach = await fetchCoach(supabaseClient, numericTeamId);
    return { players, coach };
  } catch (err) {
    logger.error('team.roster', 'getRoster:error:exception', {
      msg: (err as Error)?.message,
    });
    track('Team.Roster.Fetch.Error', { reason: 'exception' });
    return { players: [], coach: null };
  }
}

async function fetchCountriesById(
  supabaseClient: SupabaseClientType,
  players: SupabasePlayerRow[],
) {
  const ids = Array.from(
    new Set(
      players
        .map((player) => toPositiveNumber(player.country_id))
        .filter((value): value is number => value !== null),
    ),
  );
  const countries = new Map<number, { name?: string | null; flag_image?: string | null }>();
  if (ids.length === 0) return countries;

  try {
    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (name: string) => unknown }).from(table);
    const { data, error } = await (
      fromUntyped('countries') as {
        select: (sel: string) => {
          in: (col: string, values: number[]) => QueryResponse;
        };
      }
    )
      .select('id, name, flag_image')
      .in('id', ids);

    if (error) {
      logger.warn('team.roster', 'getRoster:countries:error', {
        code: error.code,
        msg: error.message,
      });
      return countries;
    }

    for (const row of (data ?? []) as SupabaseCountryRow[]) {
      const id = toPositiveNumber(row.id);
      if (id === null) continue;
      countries.set(id, {
        name: row.name ?? null,
        flag_image: row.flag_image ?? null,
      });
    }
  } catch (err) {
    logger.warn('team.roster', 'getRoster:countries:exception', {
      msg: (err as Error)?.message,
    });
  }

  return countries;
}

async function fetchPositionsById(
  supabaseClient: SupabaseClientType,
  players: SupabasePlayerRow[],
) {
  const ids = Array.from(
    new Set(
      players
        .map((player) => toPositiveNumber(player.position_id))
        .filter((value): value is number => value !== null),
    ),
  );
  const positions = new Map<number, string>();
  if (ids.length === 0) return positions;

  try {
    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (name: string) => unknown }).from(table);
    const { data, error } = await (
      fromUntyped('type') as {
        select: (sel: string) => {
          in: (col: string, values: number[]) => QueryResponse;
        };
      }
    )
      .select('id, name')
      .in('id', ids);

    if (error) {
      logger.warn('team.roster', 'getRoster:positions:error', {
        code: error.code,
        msg: error.message,
      });
      return positions;
    }

    for (const row of (data ?? []) as SupabasePositionRow[]) {
      const id = toPositiveNumber(row.id);
      if (id === null) continue;
      positions.set(id, row.name ?? '');
    }
  } catch (err) {
    logger.warn('team.roster', 'getRoster:positions:exception', {
      msg: (err as Error)?.message,
    });
  }

  return positions;
}

async function fetchCoach(
  supabaseClient: SupabaseClientType,
  teamId: number,
): Promise<Coach | null> {
  try {
    const { data, error } = await supabaseClient
      .from('team_coaches')
      .select(
        `
          coach:coaches!team_coaches_coach_id_fkey(
            id,
            display_name,
            name,
            common_name,
            firstname,
            lastname,
            image_path,
            country:countries!coaches_country_id_fkey(name, flag_image)
          )
        `,
      )
      .eq('team_id', teamId)
      .order('active', { ascending: false })
      .order('start', { ascending: false })
      .limit(1);

    if (error) {
      logger.warn('team.roster', 'getRoster:coach:error', {
        code: error.code,
        msg: error.message,
      });
      return null;
    }

    const rows = (data ?? []) as unknown as SupabaseCoachRow[];
    const coachRow = rows[0]?.coach ?? null;
    if (!coachRow) return null;

    const displayName = resolveCoachName(coachRow);
    if (!displayName) return null;
    const parsedCoach = CoachSchema.safeParse({
      id: coachRow.id,
      display_name: displayName,
      image_path: coachRow.image_path ?? null,
      country: coachRow.country ?? null,
    });

    if (!parsedCoach.success) {
      logger.warn('team.roster', 'getRoster:coach:validation', {
        issues: parsedCoach.error.issues,
      });
      return null;
    }
    return parsedCoach.data;
  } catch (err) {
    logger.warn('team.roster', 'getRoster:coach:exception', {
      msg: (err as Error)?.message,
    });
    return null;
  }
}

function toPositiveNumber(value: unknown): number | null {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

function resolveCoachName(coach: NonNullable<SupabaseCoachRow['coach']>): string {
  const candidates = [
    coach.display_name,
    coach.common_name,
    coach.name,
    [coach.firstname, coach.lastname].filter(Boolean).join(' ').trim(),
  ];
  for (const value of candidates) {
    const v = (value ?? '').toString().trim();
    if (v) return v;
  }
  return '';
}
