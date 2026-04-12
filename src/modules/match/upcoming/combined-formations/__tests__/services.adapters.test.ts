// File: src/modules/match/upcoming/combined-formations/__tests__/services.adapters.test.ts
// Descrizione: Test adapter servizi (official/frequent -> PlayerView).
// Responsabilita: Coprire separazione team, ordinamento, invalid field handling.

import { logger } from '@/core/logger/logger';

import {
  adaptFrequentLineups,
  adaptOfficialLineups,
} from '../../combined-formations/services/adapters';

jest.mock('@/core/logger/logger', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('combined-formations adapters', () => {
  const loggerWarnMock = logger.warn as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('adaptOfficialLineups maps players and computes formations', () => {
    const rows = [
      {
        fixture_id: '10',
        team_id: 'H',
        player_id: 'h-gk',
        formation_field: '4-3-3#1-1',
        player: { id: 'h-gk', display_name: 'H GK', jersey: 1, image_path: null, team_id: 'H' },
      },
      {
        fixture_id: '10',
        team_id: 'H',
        player_id: 'h-d1',
        formation_field: '4-3-3#2-2',
        player: { id: 'h-d1', display_name: 'H D1', jersey: 2, image_path: 'p', team_id: 'H' },
      },
      {
        fixture_id: '10',
        team_id: 'H',
        player_id: 'h-d2',
        formation_field: '4-3-3#2-1',
        player: { id: 'h-d2', display_name: 'H D2', jersey: 3, image_path: null, team_id: 'H' },
      },
      {
        fixture_id: '10',
        team_id: 'A',
        player_id: 'a-d1',
        formation_field: '3-5-2#2-1',
        player: { id: 'a-d1', display_name: 'A D1', jersey: 4, image_path: null, team_id: 'A' },
      },
    ];

    const out = adaptOfficialLineups(rows, { homeTeamId: 'H', awayTeamId: 'A' });

    expect(out).toBeTruthy();
    expect(out?.isOfficial).toBe(true);
    expect(out?.homePlayers.length).toBe(3);
    expect(out?.awayPlayers.length).toBe(1);
    expect(out?.homePlayers[1].name).toBe('H D2'); // ordinamento row/col
    expect(out?.homeFormation).toBe('2');
    expect(out?.awayFormation).toBe('1');
  });

  test('adaptOfficialLineups skips invalid formation_field and returns null when empty', () => {
    const rows = [
      {
        fixture_id: '10',
        team_id: 'H',
        player_id: 'h-bad',
        formation_field: 'invalid',
        player: {
          id: 'h-bad',
          display_name: 'Invalid Player',
          jersey: 11,
          image_path: null,
          team_id: 'H',
        },
      },
    ];

    const out = adaptOfficialLineups(rows, { homeTeamId: 'H', awayTeamId: 'A' });
    expect(out).toBeNull();
    expect(loggerWarnMock).toHaveBeenCalled();
  });

  test('adaptFrequentLineups maps both sides and marks as non-official', () => {
    const homeRows = [
      {
        team_id: 'H',
        player_id: 'h-1',
        formation_field: '4-2-3-1#2-1',
        player: { id: 'h-1', display_name: 'Home One', jersey: 6, image_path: null, team_id: 'H' },
      },
    ];
    const awayRows = [
      {
        team_id: 'A',
        player_id: 'a-1',
        formation_field: '3-5-2#2-1',
        player: { id: 'a-1', display_name: 'Away One', jersey: 7, image_path: null, team_id: 'A' },
      },
    ];

    const out = adaptFrequentLineups(homeRows, awayRows, { homeTeamId: 'H', awayTeamId: 'A' });
    expect(out).toBeTruthy();
    expect(out?.isOfficial).toBe(false);
    expect(out?.homeFormation).toBe('1');
    expect(out?.awayFormation).toBe('1');
  });
});
