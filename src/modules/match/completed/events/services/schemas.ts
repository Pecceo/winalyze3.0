// File: src/modules/match/completed/events/services/schemas.ts
// Descrizione: Schemi Zod per gli eventi e le entità collegate (giocatori, tipo evento) del match completato.
// Responsabilità: Validare e tipizzare la risposta di Supabase per gli eventi.
// Utilizzo: Usato da getMatchEvents per validare runtime i dati prima di esporli al resto del modulo.

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

// Players from join
export const PlayerSchema = z
  .object({
    id: z.union([z.string(), z.number()]),
    name: z.string().nullable().optional(),
    display_name: z.string().nullable().optional(),
    team_id: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .nullable()
  .optional();

export const ParticipantSchema = z
  .object({
    id: z.union([z.string(), z.number()]),
    name: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

export const EventTypeSchema = z
  .object({
    id: z.number().optional(),
    name: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

export const RawEventSchema = z.object({
  id: z.union([z.string(), z.number()]),
  fixture_id: z.union([z.string(), z.number()]),
  minute: z.union([z.string(), z.number(), z.null()]).optional(),
  type: EventTypeSchema,
  player: PlayerSchema,
  related_player: PlayerSchema,
  player_id: z.union([z.string(), z.number()]).nullable().optional(),
  info: z.string().nullable().optional(),
  participant_id: z.union([z.string(), z.number()]).nullable().optional(),
  participant: ParticipantSchema,
});

export type RawEvent = ZInfer<typeof RawEventSchema>;

export const RawEventsListSchema = z.array(RawEventSchema);

// Esportazioni: RawEventSchema e RawEventsListSchema definiscono la forma raw degli eventi provenienti da Supabase.
