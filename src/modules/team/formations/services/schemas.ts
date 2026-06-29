// File: src/modules/team/formations/services/schemas.ts
// Descrizione: Schemi Zod per validare i dati raw (lineups) e il payload dominio IdealFormation.
// Responsabilità: Validazione runtime dei dati da Supabase + struttura finale restituita dal service.
// Utilizzo: import { LineupRowsSchema, IdealFormationSchema } from './schemas';

// Import librerie di base
import { z } from 'zod';
// Import type-only per usare l'alias ufficiale di Zod per l'inferenza dei tipi
import type { infer as ZInfer } from 'zod';

/**
 * Tipi derivati via alias `ZInfer` (z.infer) per evitare ReturnType e allineare alla migrazione zod-infer.
 * Se cambi lo schema, i tipi vengono aggiornati automaticamente (ricordare un typecheck dopo modifiche sostanziali).
 */

export const LineupRowSchema = z
  .object({
    fixture_id: z.union([z.number(), z.string()]),
    team_id: z.union([z.number(), z.string()]),
    player_id: z.union([z.number(), z.string()]),
    type_id: z.union([z.number(), z.string()]).nullable().optional(),
    formation_field: z.string().nullable().optional(), // es. "2:3"
    fixture: z
      .object({
        home_team_id: z.union([z.number(), z.string()]).nullable().optional(),
        away_team_id: z.union([z.number(), z.string()]).nullable().optional(),
        league_id: z.union([z.number(), z.string()]).nullable().optional(),
        season_id: z.union([z.number(), z.string()]).nullable().optional(),
      })
      .nullable()
      .optional(),
    player: z
      .object({
        id: z.union([z.number(), z.string()]),
        display_name: z.string().nullable().optional(),
        jersey: z.union([z.string(), z.number()]).nullable().optional(),
        image_path: z.string().nullable().optional(),
        captain: z.union([z.boolean(), z.number()]).nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .passthrough();

export const LineupRowsSchema = z.array(LineupRowSchema);

// Tipi derivati da Zod tramite z.infer (type-safety più chiara)
// Nota: in questo progetto l'uso di z.infer genera problemi di namespace nel typechecker.
// Manteniamo ReturnType per compatibilità con la toolchain attuale.
// Usa l'alias type-safe esportato da Zod (evita l'accesso via namespace z.infer)
export type LineupRow = ZInfer<typeof LineupRowSchema>;
export type LineupRows = ZInfer<typeof LineupRowsSchema>;

// Schema dominio PlayerInField / IdealFormation centralizzato (miglioria robustezza)
export const PlayerInFieldSchema = z.object({
  id: z.number(),
  name: z.string(),
  number: z.union([z.string(), z.number()]),
  photo: z.string().nullable(),
  team_id: z.number(),
  row: z.number(),
  col: z.number(),
  isPlaceholder: z.boolean().optional(),
  isCaptain: z.boolean().optional(),
});

export const IdealFormationSchema = z.object({
  formation: z.string(),
  players: z.array(PlayerInFieldSchema).default([]),
  sampleMatches: z.number().nullable().optional(),
});

export type PlayerInFieldDomain = ZInfer<typeof PlayerInFieldSchema>;
export type IdealFormationDomain = ZInfer<typeof IdealFormationSchema>;

export const IdealFormationRpcPositionSchema = z.object({
  player_id: z.coerce.number().nullable().optional(),
  display_name: z.string().nullable().optional(),
  jersey: z.union([z.string(), z.number()]).nullable().optional(),
  image_path: z.string().nullable().optional(),
  team_id: z.coerce.number(),
  row: z.coerce.number(),
  col: z.coerce.number(),
  is_captain: z.boolean().nullable().optional(),
  occurrence_count: z.coerce.number().optional(),
  occurrence_percentage: z.coerce.number().optional(),
});

const parseArrayInput = (value: unknown) => (Array.isArray(value) ? value : []);

export const IdealFormationRpcRowSchema = z.object({
  formation: z.string().nullable().optional().default(''),
  positions: z.preprocess(parseArrayInput, z.array(IdealFormationRpcPositionSchema)),
  sample_matches: z.coerce.number().optional(),
  formation_occurrences: z.coerce.number().optional(),
  used_season_fallback: z.boolean().nullable().optional(),
});

export const IdealFormationRpcRowsSchema = z.array(IdealFormationRpcRowSchema);

export type IdealFormationRpcPosition = ZInfer<typeof IdealFormationRpcPositionSchema>;
export type IdealFormationRpcRow = ZInfer<typeof IdealFormationRpcRowSchema>;
