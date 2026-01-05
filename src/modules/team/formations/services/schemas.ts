// File: src/modules/team/formations/services/schemas.ts
// Descrizione: Schemi Zod per validare i dati raw (frequent_lineups) e il payload dominio IdealFormation.
// Responsabilità: Validazione runtime dei dati da Supabase + struttura finale restituita dal service.
// Utilizzo: import { FrequentLineupRowsSchema, IdealFormationSchema } from './schemas';

// Import librerie di base
import { z } from 'zod';
// Import type-only per usare l'alias ufficiale di Zod per l'inferenza dei tipi
import type { infer as ZInfer } from 'zod';

/**
 * Tipi derivati via alias `ZInfer` (z.infer) per evitare ReturnType e allineare alla migrazione zod-infer.
 * Se cambi lo schema, i tipi vengono aggiornati automaticamente (ricordare un typecheck dopo modifiche sostanziali).
 */

export const FrequentLineupRowSchema = z.object({
  id: z.number().optional(),
  team_id: z.number(),
  player_id: z.number(),
  formation_field: z.string(), // es. "2:3"
  player: z
    .object({
      id: z.number(),
      display_name: z.string().nullable().optional(),
      jersey: z.union([z.string(), z.number()]).nullable().optional(),
      image_path: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const FrequentLineupRowsSchema = z.array(FrequentLineupRowSchema);

// Tipi derivati da Zod tramite z.infer (type-safety più chiara)
// Nota: in questo progetto l'uso di z.infer genera problemi di namespace nel typechecker.
// Manteniamo ReturnType per compatibilità con la toolchain attuale.
// Usa l'alias type-safe esportato da Zod (evita l'accesso via namespace z.infer)
export type FrequentLineupRow = ZInfer<typeof FrequentLineupRowSchema>;
export type FrequentLineupRows = ZInfer<typeof FrequentLineupRowsSchema>;

// Schema dominio PlayerInField / IdealFormation centralizzato (miglioria robustezza)
export const PlayerInFieldSchema = z.object({
  id: z.number(),
  name: z.string(),
  number: z.union([z.string(), z.number()]),
  photo: z.string().nullable(),
  team_id: z.number(),
  row: z.number(),
  col: z.number(),
});

export const IdealFormationSchema = z.object({
  formation: z.string(),
  players: z.array(PlayerInFieldSchema).default([]),
});

export type PlayerInFieldDomain = ZInfer<typeof PlayerInFieldSchema>;
export type IdealFormationDomain = ZInfer<typeof IdealFormationSchema>;
