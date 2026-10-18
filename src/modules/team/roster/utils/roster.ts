// File: src/modules/team/roster/utils/roster.ts
// Descrizione: Derivazioni pure per la rosa: riepilogo per reparto + helper colore/label di ruolo.
// Responsabilità: Logica testabile riusata da RosterSummary, FiltersChips, RosterList, RosterCard.

import type { Player } from '../types';

export type RoleKey = 'GK' | 'DEF' | 'MID' | 'ATT';

export type RosterSummary = {
  total: number;
  byRole: Record<RoleKey, number>;
  nationalities: number;
};

export type RoleAccentPalette = Record<RoleKey, string>;

// Ordine di reparto usato per breakdown e intestazioni.
export const ROLE_KEYS: RoleKey[] = ['GK', 'DEF', 'MID', 'ATT'];

const ROLE_TO_KEY: Record<string, RoleKey> = {
  Goalkeeper: 'GK',
  Defender: 'DEF',
  Midfielder: 'MID',
  Attacker: 'ATT',
};

// Suffisso chiave i18n per reparto (riusato per roles.* e roleSingular.*).
const KEY_TO_I18N: Record<RoleKey, string> = {
  GK: 'goalkeeper',
  DEF: 'defender',
  MID: 'midfielder',
  ATT: 'attacker',
};

export function getRoleKey(role: string | null | undefined): RoleKey | null {
  if (!role) return null;
  return ROLE_TO_KEY[role] ?? null;
}

export function getRoleI18nKey(role: string | null | undefined): string | null {
  const key = getRoleKey(role);
  return key ? KEY_TO_I18N[key] : null;
}

export function roleKeyToI18n(key: RoleKey): string {
  return KEY_TO_I18N[key];
}

export function getRoleAccent(
  role: string | null | undefined,
  palette: RoleAccentPalette,
): string | null {
  const key = getRoleKey(role);
  return key ? palette[key] : null;
}

export function summarizeRoster(players: Player[]): RosterSummary {
  const byRole: Record<RoleKey, number> = { GK: 0, DEF: 0, MID: 0, ATT: 0 };
  const countries = new Set<string>();
  for (const player of players) {
    const key = getRoleKey(player.role);
    if (key) byRole[key] += 1;
    const name = player.country?.name?.trim();
    if (name) countries.add(name.toLowerCase());
  }
  return { total: players.length, byRole, nationalities: countries.size };
}
