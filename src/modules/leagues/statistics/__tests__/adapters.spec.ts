import { mapRawRowToPlayerStat } from '../services/adapters';

describe('mapRawRowToPlayerStat', () => {
  it('maps numeric and string values with fallbacks', () => {
    const row = {
      player_id: 10,
      team_id: 3,
      league_id: 1,
      total_goals: '7',
      players: {
        id: 10,
        name: 'John Doe',
        display_name: 'J. Doe',
        country_id: 34,
        image_path: null,
      },
      teams: {
        id: 3,
        name: 'Team X',
        logo: null,
      },
    };

    const mapped = mapRawRowToPlayerStat(row, 'total_goals', { unknownTeamLabel: 'Unknown' });
    expect(mapped.id).toBe('10');
    expect(mapped.value).toBe(7);
    expect(mapped.team_name).toBe('Team X');
    expect(mapped.team_logo).toContain('dicebear');
    expect(mapped.photo).toContain('dicebear');
  });

  it('uses unknown team label fallback', () => {
    const mapped = mapRawRowToPlayerStat(
      { total_assists: 2, players: { name: 'A' }, teams: null },
      'total_assists',
      { unknownTeamLabel: 'Sconosciuta' },
    );
    expect(mapped.team_name).toBe('Sconosciuta');
  });
});
