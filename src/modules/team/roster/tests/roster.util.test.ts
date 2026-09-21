// File: src/modules/team/roster/tests/roster.util.test.ts
// Descrizione: Test delle derivazioni pure della rosa (summarizeRoster / role helpers).

import type { Player } from '@/modules/team/roster/types';
import {
  getRoleAccent,
  getRoleKey,
  summarizeRoster,
  type RoleAccentPalette,
} from '@/modules/team/roster/utils/roster';

const mk = (role: string | null, country: string | null, id: string): Player =>
  ({
    id,
    display_name: 'X',
    jersey: null,
    captain: null,
    role,
    country: country ? { name: country, flag_image: null } : null,
  }) as unknown as Player;

describe('summarizeRoster', () => {
  it('conta per reparto e nazionalità distinte (case-insensitive)', () => {
    const players = [
      mk('Goalkeeper', 'Italy', '1'),
      mk('Defender', 'Italy', '2'),
      mk('Defender', 'France', '3'),
      mk('Midfielder', null, '4'),
      mk('Attacker', 'france', '5'),
      mk('Coach', 'Spain', '6'),
    ];
    const summary = summarizeRoster(players);
    expect(summary.total).toBe(6);
    expect(summary.byRole).toEqual({ GK: 1, DEF: 2, MID: 1, ATT: 1 });
    expect(summary.nationalities).toBe(3); // Italy, France, Spain
  });

  it('gestisce la rosa vuota', () => {
    expect(summarizeRoster([])).toEqual({
      total: 0,
      byRole: { GK: 0, DEF: 0, MID: 0, ATT: 0 },
      nationalities: 0,
    });
  });
});

describe('getRoleKey', () => {
  it('mappa i ruoli noti', () => {
    expect(getRoleKey('Goalkeeper')).toBe('GK');
    expect(getRoleKey('Attacker')).toBe('ATT');
  });
  it('ritorna null per ruoli sconosciuti o assenti', () => {
    expect(getRoleKey('Coach')).toBeNull();
    expect(getRoleKey(null)).toBeNull();
  });
});

describe('getRoleAccent', () => {
  const palette: RoleAccentPalette = { GK: 'gk', DEF: 'def', MID: 'mid', ATT: 'att' };
  it('ritorna il colore del reparto o null', () => {
    expect(getRoleAccent('Defender', palette)).toBe('def');
    expect(getRoleAccent('Unknown', palette)).toBeNull();
  });
});
