// File: src/modules/team/roster/types/index.ts
// Descrizione: Tipi del dominio Team Roster.
// Responsabilità: Esportare i tipi derivati dagli schemi Zod definiti nei services.
// Utilizzo: import type { Player, Role } from '@/src/modules/team/roster/types'

import { CoachSchema, PlayerSchema, type RosterDataCompleteness } from '../services/schemas';

export type Player = ReturnType<(typeof PlayerSchema)['parse']>;
export type Coach = ReturnType<(typeof CoachSchema)['parse']>;
export type Role = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Attacker';
export type RosterData = {
  players: Player[];
  coach: Coach | null;
  dataCompleteness?: NonNullable<RosterDataCompleteness>;
};
