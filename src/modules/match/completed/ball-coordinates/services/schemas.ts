// File: src/modules/match/completed/ball-coordinates/services/schemas.ts
// Descrizione: Schemi Zod per validare le coordinate dei tiri provenienti da Supabase.
// Responsabilità: Fornire validazione runtime per le righe della tabella ballcoordinates.
// Utilizzo: Importati dal service getBallCoordinates e dai tipi condivisi del modulo.

import { z } from 'zod';

// Tipi DB raw utili per il service Supabase (prima della trasformazione con Zod)
export type BallCoordinateShotDBRow = {
  id: string | number;
  fixture_id: string | number;
  team_id: string | number;
  player_id?: string | number | null;
  playercoordinates_x?: number | string | null;
  playercoordinates_y?: number | string | null;
  goalmouthcoordinates_x?: number | string | null;
  goalmouthcoordinates_y?: number | string | null;
  goalmouthcoordinates_z?: number | string | null;
  shottype?: string | null;
  situation?: string | null;
  bodypart?: string | null;
  time?: number | string | null;
  xg?: number | string | null;
  xgot?: number | string | null;
  is_goal?: boolean | null;
  goalmouth_location?: string | null;
  player?: {
    id?: string | number | null;
    display_name?: string | null;
    jersey?: number | string | null;
  } | null;
  team?: {
    id?: string | number | null;
    name?: string | null;
    logo?: string | null;
  } | null;
};

const IdentifierSchema = z
  .union([z.string(), z.number()])
  .transform((value: string | number) => String(value));

const NullableNumber = z
  .union([z.number(), z.string()])
  .transform((value: number | string) => {
    const numeric = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(numeric) ? numeric : null;
  })
  .nullable()
  .or(z.null());

export const BallCoordinatePlayerSchema = z
  .object({
    id: IdentifierSchema.nullable().optional(),
    display_name: z.string().nullable().optional(),
    jersey: NullableNumber,
  })
  .partial();

export const BallCoordinateTeamSchema = z
  .object({
    id: IdentifierSchema.nullable().optional(),
    name: z.string().nullable().optional(),
    logo: z.string().nullable().optional(),
  })
  .partial();

export const BallCoordinateShotSchema = z.object({
  id: IdentifierSchema,
  fixture_id: IdentifierSchema,
  team_id: IdentifierSchema,
  player_id: IdentifierSchema.nullable().optional(),
  playercoordinates_x: NullableNumber,
  playercoordinates_y: NullableNumber,
  goalmouthcoordinates_x: NullableNumber,
  goalmouthcoordinates_y: NullableNumber,
  goalmouthcoordinates_z: NullableNumber,
  shottype: z.string().nullable().optional(),
  situation: z.string().nullable().optional(),
  bodypart: z.string().nullable().optional(),
  time: NullableNumber,
  xg: NullableNumber.optional(),
  xgot: NullableNumber.optional(),
  is_goal: z.boolean().nullable().optional(),
  goalmouth_location: z.string().nullable().optional(),
  player: BallCoordinatePlayerSchema.nullable().optional(),
  team: BallCoordinateTeamSchema.nullable().optional(),
});

export const BallCoordinateShotListSchema = z.array(BallCoordinateShotSchema);
