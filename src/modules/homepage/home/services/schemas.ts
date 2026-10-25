// File: src/modules/homepage/home/services/schemas.ts
// Descrizione: Schemi Zod per Home (ex Leagues).

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const LeagueSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  logo: z.string().optional(),
  color: z.string().optional(),
  gradient_start_color: z.string().nullish(),
  gradient_end_color: z.string().nullish(),
  logo_backplate_color: z.string().nullish(),

  country: z.string().optional(),
  country_id: z.number().optional(),
  country_code: z.string().optional(),
  country_continent: z.string().optional(),
  flag: z.string().optional(),
  current_season: z.string().optional(),
});

export const LeagueListSchema = z.array(LeagueSchema);

export const HomeLeagueWithColorRowSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string().nullable(),
  logo: z.string().nullable(),
  current_season_name: z.string().nullable(),
  country_id: z.number().nullable(),
  country_name: z.string().nullable(),
  country_flag: z.string().nullable(),
  country_code: z.string().nullable(),
  country_continent: z.string().nullable(),
  background_color: z.string().nullable(),
  gradient_start_color: z.string().nullish(),
  gradient_end_color: z.string().nullish(),
  logo_backplate_color: z.string().nullish(),
});

export const HomeLeagueWithColorRowListSchema = z.array(HomeLeagueWithColorRowSchema);

export const SearchResultSchema = z.object({
  id: z
    .string()
    .min(1)
    .refine(
      (v: string) => v.toLowerCase() !== 'null' && v.toLowerCase() !== 'undefined',
      'invalid id',
    ),
  name: z.string().min(1),
  image: z.string().optional(),
  type: z.enum(['league', 'team', 'player', 'referee']),
  countryName: z.string().min(1).optional(),
  countryFlag: z.string().optional(),
  teamName: z.string().min(1).optional(),
});

export const SearchResultListSchema = z.array(SearchResultSchema);

export const SearchRpcRowSchema = z.object({
  id: z.union([z.number(), z.string()]),
  type: z.enum(['league', 'team', 'player', 'referee']),
  name: z.string().min(1),
  image: z.string().nullable().optional(),
  team_name: z.string().nullable().optional(),
  country_name: z.string().nullable().optional(),
  rank: z.number().int().min(1),
});

export const SearchRpcRowListSchema = z.array(SearchRpcRowSchema);

export type League = ZInfer<typeof LeagueSchema>;
export type LeagueList = ZInfer<typeof LeagueListSchema>;
export type HomeLeagueWithColorRow = ZInfer<typeof HomeLeagueWithColorRowSchema>;
export type SearchResult = ZInfer<typeof SearchResultSchema>;
export type SearchRpcRow = ZInfer<typeof SearchRpcRowSchema>;
