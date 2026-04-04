// File: src/modules/leagues/statistics/services/adapters.ts
// Descrizione: Adapter raw -> domain per le statistiche giocatori.
// Responsabilità: Mappare una riga Supabase in PlayerStat tipizzato.
// Utilizzo: Usato dalle query di servizio.

// Import componenti/moduli interni
import type { CategoryField, PlayerStat } from './schemas';

export interface RawRow {
  player_id?: string | number | null;
  team_id?: string | number | null;
  league_id?: string | number | null;
  [key: string]: unknown;
  players?: {
    id?: string | number | null;
    name?: string | null;
    image_path?: string | null;
    position_id?: number | null;
    country_id?: number | null;
    display_name?: string | null;
    team_id?: string | number | null;
  } | null;
  teams?: {
    id?: string | number | null;
    name?: string | null;
    logo?: string | null;
  } | null;
}

export function mapRawRowToPlayerStat(
  item: RawRow,
  field: CategoryField,
  opts?: { unknownTeamLabel?: string },
): PlayerStat {
  const rawValue = item[field];
  const value =
    typeof rawValue === 'number'
      ? rawValue
      : typeof rawValue === 'string'
        ? Number(rawValue) || 0
        : 0;

  const playerId = item.player_id ?? item.players?.id ?? '';

  const playerName = item.players?.display_name ?? item.players?.name ?? null;

  const teamName = item.teams?.name ?? opts?.unknownTeamLabel ?? 'Unknown Team';

  const teamLogo =
    item.teams?.logo ?? `https://api.dicebear.com/7.x/avataaars/svg?seed=${teamName}`;

  const photo =
    item.players?.image_path ??
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${playerName ?? 'unknown'}`;

  return {
    id: String(playerId),
    name: item.players?.name ?? null,
    display_name: item.players?.display_name ?? null,
    country_id: item.players?.country_id ?? null,
    photo,
    team_name: teamName,
    team_logo: teamLogo,
    value,
  };
}
