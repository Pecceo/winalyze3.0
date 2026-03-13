// File: src/modules/homepage/home/services/schemas.ts
// Descrizione: Schemi Zod per Home (ex Leagues).

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const LeagueSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  logo: z.string().optional(),
  color: z.string().optional(),
  country: z.string().optional(),
  country_id: z.number().optional(),
  country_code: z.string().optional(),
  country_continent: z.string().optional(),
  flag: z.string().optional(),
  current_season: z.string().optional(),
});

export const LeagueListSchema = z.array(LeagueSchema);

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
  type: z.enum(['team', 'player', 'referee']),
  teamName: z.string().min(1).optional(),
});

export const SearchResultListSchema = z.array(SearchResultSchema);

export type League = ZInfer<typeof LeagueSchema>;
export type LeagueList = ZInfer<typeof LeagueListSchema>;
export type SearchResult = ZInfer<typeof SearchResultSchema>;
