// File: src/modules/leagues/performance/services/schemas.ts
// Descrizione: Definizioni tipi dominio Performance e Zod schemas per validare record Supabase + adapter.
// Responsabilità: Fornire contratti statici (interfacce TS) e validazione runtime (Zod) per TeamStats; conversione Raw->TeamStats.
// Utilizzo: Importato dai servizi (queries) e dai consumer (hooks/componenti) per tipi forti e parsing sicuro.
// Note: I campi base numerici null vengono normalizzati a 0; i dati flow mancanti restano null.

// Import terze parti
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

// Tipi dominio minimali
export const TeamMiniSchema = z.object({
  id: z.coerce.string(),
  name: z.string(),
  logo: z.string().nullable().default(null),
});
export type TeamMini = ZInfer<typeof TeamMiniSchema>;

// Tipo grezzo proveniente da Supabase (prima della normalizzazione)
export const RawTeamStatsSchema = z.object({
  team_id: z.coerce.string(),
  league_id: z.coerce.string(),
  season_id: z.coerce.string().nullable().optional(),
  matches_played: z.number().nullable().default(0),
  avg_goals_for: z.number().nullable().default(0),
  avg_goals_against: z.number().nullable().default(0),
  avg_possession: z.number().nullable().default(0),
  avg_shots_for: z.number().nullable().default(0),
  avg_shots_against: z.number().nullable().default(0),
  avg_shots_on_target_for: z.number().nullable().default(0),
  avg_shots_on_target_against: z.number().nullable().default(0),
  avg_shots_off_for: z.number().nullable().default(0),
  avg_shots_off_against: z.number().nullable().default(0),
  avg_shots_inside_for: z.number().nullable().default(0),
  avg_shots_inside_against: z.number().nullable().default(0),
  avg_shots_outside_for: z.number().nullable().default(0),
  avg_shots_outside_against: z.number().nullable().default(0),
  avg_shots_blocked_for: z.number().nullable().default(0),
  avg_shots_blocked_against: z.number().nullable().default(0),
  avg_corners_for: z.number().nullable().default(0),
  avg_corners_against: z.number().nullable().default(0),
  avg_fouls_for: z.number().nullable().default(0),
  avg_fouls_against: z.number().nullable().default(0),
  avg_offsides_for: z.number().nullable().default(0),
  avg_offsides_against: z.number().nullable().default(0),
  avg_saves_for: z.number().nullable().default(0),
  avg_saves_against: z.number().nullable().default(0),
  avg_tackles_for: z.number().nullable().default(0),
  avg_tackles_against: z.number().nullable().default(0),
  avg_interceptions_for: z.number().nullable().default(0),
  avg_interceptions_against: z.number().nullable().default(0),
  avg_yellow_cards_for: z.number().nullable().default(0),
  avg_yellow_cards_against: z.number().nullable().default(0),
  avg_red_cards_for: z.number().nullable().default(0),
  avg_red_cards_against: z.number().nullable().default(0),
  team: TeamMiniSchema.nullable().default(null),
});
export type RawTeamStats = ZInfer<typeof RawTeamStatsSchema>;

export const RawTeamMatchFlowStatsSchema = z.object({
  team_id: z.coerce.string(),
  league_id: z.coerce.string(),
  season_id: z.coerce.string().nullable().optional(),
  venue: z.string(),
  avg_dangerous_attacks_for: z.coerce.number().nullable().default(null),
  avg_passes_for: z.coerce.number().nullable().default(null),
  pass_accuracy_for_pct: z.coerce.number().nullable().default(null),
  cross_accuracy_for_pct: z.coerce.number().nullable().default(null),
});
export type RawTeamMatchFlowStats = ZInfer<typeof RawTeamMatchFlowStatsSchema>;

// Tipo adattato utilizzato dal resto del modulo (base definita, campi flow esplicitamente nullable)
export interface TeamStats {
  team_id: string;
  league_id: string;
  season_id?: string | null;
  matches_played: number;
  avg_goals_for: number;
  avg_goals_against: number;
  avg_possession: number;
  avg_shots_for: number;
  avg_shots_against: number;
  avg_shots_on_target_for: number;
  avg_shots_on_target_against: number;
  avg_shots_off_for: number;
  avg_shots_off_against: number;
  avg_shots_inside_for: number;
  avg_shots_inside_against: number;
  avg_shots_outside_for: number;
  avg_shots_outside_against: number;
  avg_shots_blocked_for: number;
  avg_shots_blocked_against: number;
  avg_corners_for: number;
  avg_corners_against: number;
  avg_fouls_for: number;
  avg_fouls_against: number;
  avg_offsides_for: number;
  avg_offsides_against: number;
  avg_saves_for: number;
  avg_saves_against: number;
  avg_tackles_for: number;
  avg_tackles_against: number;
  avg_interceptions_for: number;
  avg_interceptions_against: number;
  avg_yellow_cards_for: number;
  avg_yellow_cards_against: number;
  avg_red_cards_for: number;
  avg_red_cards_against: number;
  avg_dangerous_attacks_for: number | null;
  avg_passes_for: number | null;
  pass_accuracy_for_pct: number | null;
  cross_accuracy_for_pct: number | null;
  team: TeamMini | null;
}

// Adapter: converte RawTeamStats validato in TeamStats normalizzato
export function adaptTeamStats(raw: RawTeamStats): TeamStats {
  return {
    team_id: raw.team_id,
    league_id: raw.league_id,
    season_id: raw.season_id ?? null,
    matches_played: Number(raw.matches_played ?? 0),
    avg_goals_for: Number(raw.avg_goals_for ?? 0),
    avg_goals_against: Number(raw.avg_goals_against ?? 0),
    avg_possession: Number(raw.avg_possession ?? 0),
    avg_shots_for: Number(raw.avg_shots_for ?? 0),
    avg_shots_against: Number(raw.avg_shots_against ?? 0),
    avg_shots_on_target_for: Number(raw.avg_shots_on_target_for ?? 0),
    avg_shots_on_target_against: Number(raw.avg_shots_on_target_against ?? 0),
    avg_shots_off_for: Number(raw.avg_shots_off_for ?? 0),
    avg_shots_off_against: Number(raw.avg_shots_off_against ?? 0),
    avg_shots_inside_for: Number(raw.avg_shots_inside_for ?? 0),
    avg_shots_inside_against: Number(raw.avg_shots_inside_against ?? 0),
    avg_shots_outside_for: Number(raw.avg_shots_outside_for ?? 0),
    avg_shots_outside_against: Number(raw.avg_shots_outside_against ?? 0),
    avg_shots_blocked_for: Number(raw.avg_shots_blocked_for ?? 0),
    avg_shots_blocked_against: Number(raw.avg_shots_blocked_against ?? 0),
    avg_corners_for: Number(raw.avg_corners_for ?? 0),
    avg_corners_against: Number(raw.avg_corners_against ?? 0),
    avg_fouls_for: Number(raw.avg_fouls_for ?? 0),
    avg_fouls_against: Number(raw.avg_fouls_against ?? 0),
    avg_offsides_for: Number(raw.avg_offsides_for ?? 0),
    avg_offsides_against: Number(raw.avg_offsides_against ?? 0),
    avg_saves_for: Number(raw.avg_saves_for ?? 0),
    avg_saves_against: Number(raw.avg_saves_against ?? 0),
    avg_tackles_for: Number(raw.avg_tackles_for ?? 0),
    avg_tackles_against: Number(raw.avg_tackles_against ?? 0),
    avg_interceptions_for: Number(raw.avg_interceptions_for ?? 0),
    avg_interceptions_against: Number(raw.avg_interceptions_against ?? 0),
    avg_yellow_cards_for: Number(raw.avg_yellow_cards_for ?? 0),
    avg_yellow_cards_against: Number(raw.avg_yellow_cards_against ?? 0),
    avg_red_cards_for: Number(raw.avg_red_cards_for ?? 0),
    avg_red_cards_against: Number(raw.avg_red_cards_against ?? 0),
    avg_dangerous_attacks_for: null,
    avg_passes_for: null,
    pass_accuracy_for_pct: null,
    cross_accuracy_for_pct: null,
    team: raw.team ?? null,
  };
}

// Modalità vista supportate dal modulo Performance
export type ViewMode = 'generale' | 'casa' | 'trasferta';

// Esportazioni: interfacce + schema + adapter + ViewMode.
