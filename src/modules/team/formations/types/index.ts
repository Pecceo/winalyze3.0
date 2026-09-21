// File: src/modules/team/formations/types/index.ts
// Descrizione: Tipi del modulo Formazioni (derivati da Zod via z.infer).
// Responsabilità: Esporre tipi di dominio per componenti/hook.
// Utilizzo: import type { IdealFormation } from '@/modules/team/formations';

export type RowCol = { row: number; col: number };

export type PlayerInField = {
  id: number;
  name: string;
  number: string | number;
  photo: string | null;
  team_id: number;
  isPlaceholder?: boolean;
  isCaptain?: boolean;
} & RowCol;

export type IdealFormation = {
  players: PlayerInField[];
  formation: string; // es. "4-3-3"
  sampleMatches?: number | null; // partite analizzate per calcolare la formazione
};
