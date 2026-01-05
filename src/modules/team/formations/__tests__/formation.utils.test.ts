import type { FrequentLineupRow } from '../services/schemas';
import {
  groupPlayersByRow,
  parseFormationField,
  transformFrequentLineups,
} from '../utils/formation';

type PlayerInField = {
  id: number;
  name: string;
  number: string | number;
  photo: string | null;
  row: number;
  col: number;
  team_id: number;
};

describe('formation utils', () => {
  test('parseFormationField clamps and parses correctly', () => {
    expect(parseFormationField('2:3')).toEqual({ row: 2, col: 3 });
    expect(parseFormationField('a:b')).toEqual({ row: 0, col: 0 });
    expect(parseFormationField('100:-1')).toEqual({ row: 20, col: 0 });
  });

  test('transformFrequentLineups computes formation and sorts players', () => {
    const rows: FrequentLineupRow[] = [
      {
        id: 1,
        team_id: 10,
        player_id: 1,
        formation_field: '0:0',
        player: { id: 1, display_name: 'GK', jersey: 1 },
      },
      {
        id: 2,
        team_id: 10,
        player_id: 2,
        formation_field: '1:0',
        player: { id: 2, display_name: 'DF1', jersey: 2 },
      },
      {
        id: 3,
        team_id: 10,
        player_id: 3,
        formation_field: '1:1',
        player: { id: 3, display_name: 'DF2', jersey: 3 },
      },
      {
        id: 4,
        team_id: 10,
        player_id: 4,
        formation_field: '2:0',
        player: { id: 4, display_name: 'MF1', jersey: 4 },
      },
      {
        id: 5,
        team_id: 10,
        player_id: 5,
        formation_field: '3:0',
        player: { id: 5, display_name: 'FW1', jersey: 5 },
      },
    ];

    const res = transformFrequentLineups(rows);
    expect(res.formation).toBe('2-1-1');
    expect(res.players[0].name).toBe('GK');
  });

  test('groupPlayersByRow groups and sorts by col', () => {
    const players: PlayerInField[] = [
      { id: 1, name: 'A', number: 1, photo: null, row: 2, col: 2, team_id: 1 },
      { id: 2, name: 'B', number: 2, photo: null, row: 2, col: 1, team_id: 1 },
      { id: 3, name: 'C', number: 3, photo: null, row: 1, col: 5, team_id: 1 },
    ];
    const map = groupPlayersByRow(players);
    expect(Object.keys(map).map(Number).sort()).toEqual([1, 2]);
    expect(map[2].map((p) => p.col)).toEqual([1, 2]);
  });
});
