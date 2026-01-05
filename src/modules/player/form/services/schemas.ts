// File: src/modules/player/form/services/schemas.ts

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const FixtureRow = z.object({
  id: z.union([z.string(), z.number()]),
  date_time: z.string().nullable().optional(),
  home_team_id: z.union([z.string(), z.number()]),
  away_team_id: z.union([z.string(), z.number()]),
  status: z.string().nullable().optional(),
});

export const SidelinedRow = z.object({
  fixture_id: z.union([z.string(), z.number()]),
  category: z.string().nullable().optional(),
  type_id: z.number().nullable().optional(),
  type: z
    .object({
      name: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const PlayerMatchRatingRow = z.object({
  fixture_id: z.union([z.string(), z.number()]),
  rating: z.number().nullable().optional(),
});

export const TeamRow = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
});

export const MatchItem = z.object({
  id: z.union([z.string(), z.number()]),
  date: z.string().nullable().optional(),
  opponent: z.object({
    id: z.union([z.string(), z.number()]),
    name: z.string().nullable().optional(),
    logo: z.string().nullable().optional(),
  }),
  rating: z.number().nullable().optional(),
  isHomeTeam: z.boolean().optional(),
  sidelined: z
    .object({
      typeId: z.number().nullable().optional(),
      reason: z.string().nullable().optional(),
      category: z.string().nullable().optional(),
      isRedCard: z.boolean().optional(),
    })
    .nullable()
    .optional(),
});

export type TFixtureRow = ZInfer<typeof FixtureRow>;
export type TSidelinedRow = ZInfer<typeof SidelinedRow>;
export type TTeamRow = ZInfer<typeof TeamRow>;
export type TPlayerMatchRatingRow = ZInfer<typeof PlayerMatchRatingRow>;
export type TMatchItem = ZInfer<typeof MatchItem>;
