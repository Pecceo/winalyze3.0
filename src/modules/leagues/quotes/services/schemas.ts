// File: src/modules/leagues/quotes/services/schemas.ts
// Descrizione: Schemi Zod per matches/markets/odds (più tipi legacy mantenuti per compatibilità).
// Responsabilità: Validare payload esterni prima dell'uso.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const TeamSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().min(1),
  logo: z.string().url().nullable().optional(),
});

export type Team = ZInfer<typeof TeamSchema>;

export const PlayerPositionSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().min(1),
});

export const PlayerSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  display_name: z.string().min(1),
  position_id: z.union([z.string(), z.number()]).nullable().optional(),
  position: z
    .object({
      name: z.string().optional(),
    })
    .nullable()
    .optional(),
});

export type Player = ZInfer<typeof PlayerSchema>;

export const LeagueOpenFixtureWithOddsRpcRowSchema = z.object({
  id: z.number().int().positive(),
  league_id: z.number().int().positive(),
  season_id: z.number().int().positive().nullable().optional(),
  date: z.union([z.string(), z.date()]),
  round: z.union([z.string(), z.number()]).nullable().optional(),
  status: z.union([z.string(), z.number()]).nullable().optional(),
  home_team_id: z.number().int().positive().nullable().optional(),
  home_team_name: z.string().nullable().optional(),
  home_team_logo: z.string().nullable().optional(),
  away_team_id: z.number().int().positive().nullable().optional(),
  away_team_name: z.string().nullable().optional(),
  away_team_logo: z.string().nullable().optional(),
});

export type LeagueOpenFixtureWithOddsRpcRow = ZInfer<typeof LeagueOpenFixtureWithOddsRpcRowSchema>;
export const LeagueOpenFixtureWithOddsRpcRowsSchema = z.array(
  LeagueOpenFixtureWithOddsRpcRowSchema,
);

export const FixtureSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  league_id: z.union([z.string(), z.number()]).transform(String),
  season_id: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? null : String(v))),
  date: z
    .union([z.string(), z.date()])
    .transform((v: string | Date) => (v instanceof Date ? v.toISOString() : v)),

  round: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v))),
  status: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? 'NS' : String(v))),
  home_team: TeamSchema.nullable().optional(),
  away_team: TeamSchema.nullable().optional(),
});

export type Fixture = ZInfer<typeof FixtureSchema>;

export const MarketSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().min(1),
  developer_name: z.string().optional().nullable(),
});

export type Market = ZInfer<typeof MarketSchema>;

export const OddsRowSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  fixture_id: z.union([z.string(), z.number()]).transform(String),
  market_id: z.union([z.string(), z.number()]).transform(String),
  bookmaker_id: z.union([z.string(), z.number()]).transform(String),
  bookmaker_name: z.string().min(1),
  sort_order: z.number().nullable().optional(),
  label: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  line: z.number().nullable().optional(),
  probability: z.number().nullable().optional(),
  value: z.number(),
});

export type OddsRow = ZInfer<typeof OddsRowSchema>;

// Odds: chiavi ammesse solo queste; tutte opzionali.
const OddValueSchema = z.union([
  z.number(),
  z.object({
    quote: z.number(),
    line: z.number().nullable().optional(),
  }),
]);

export const BookmakerOddsSchema = z.object({
  '1': OddValueSchema.optional(),
  X: OddValueSchema.optional(),
  '2': OddValueSchema.optional(),
  Under: OddValueSchema.optional(),
  Over: OddValueSchema.optional(),
});

export const BookmakerSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().min(1),
  odds: BookmakerOddsSchema,
});

export type Bookmaker = ZInfer<typeof BookmakerSchema>;

export const FixturesListSchema = z.array(FixtureSchema);
export const TeamsListSchema = z.array(TeamSchema);
export const PlayersListSchema = z.array(PlayerSchema);
export const BookmakersListSchema = z.array(BookmakerSchema);
export const MarketsListSchema = z.array(MarketSchema);
export const OddsRowsListSchema = z.array(OddsRowSchema);
