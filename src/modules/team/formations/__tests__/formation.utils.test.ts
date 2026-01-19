import type { LineupRow } from '../services/schemas';
import {
  buildIdealFormationFromLineups,
  computeFormationString,
  computeRowMeta,
  FORMATION_POSITION_CONFIG,
  getFallbackPositions,
  getPositionPercent,
  parseFormationField,
} from '../utils/formation';

describe('formation utils', () => {
  test('parseFormationField parses supported formats', () => {
    expect(parseFormationField('2:3')).toEqual({ row: 2, col: 3 });
    expect(parseFormationField('3-5-2#2-3')).toEqual({ row: 2, col: 3 });
    expect(parseFormationField('a:b')).toBeNull();
  });

  test('computeFormationString builds module from positions', () => {
    const positions = getFallbackPositions();
    expect(computeFormationString(positions)).toBe('4-4-2');
  });

  test('computeRowMeta and getPositionPercent handle single row', () => {
    const meta = computeRowMeta([{ row: 1, col: 1 }]);
    const { top, left } = getPositionPercent(1, 1, meta);
    expect(top).toBe(
      (FORMATION_POSITION_CONFIG.topMarginPct + FORMATION_POSITION_CONFIG.bottomMarginPct) / 2,
    );
    expect(left).toBe(50);
  });

  test('buildIdealFormationFromLineups picks most frequent signature', () => {
    const positions = getFallbackPositions();
    const buildRows = (fixtureId: number, offset: number): LineupRow[] =>
      positions.map((pos, index) => ({
        fixture_id: fixtureId,
        team_id: 10,
        player_id: index + 1 + offset,
        type_id: 11,
        formation_field: `${pos.row}:${pos.col}`,
        player: {
          id: index + 1 + offset,
          display_name: `P${index + 1 + offset}`,
          jersey: index + 1,
          image_path: null,
        },
      }));

    const rows = [...buildRows(1, 0), ...buildRows(2, 20)];
    const res = buildIdealFormationFromLineups(rows, 10);
    expect(res.formation).toBe('4-4-2');
    expect(res.players.length).toBe(11);
    // In caso di parità, sceglie il player con id più basso
    expect(res.players[0].id).toBe(1);
  });

  test('buildIdealFormationFromLineups falls back to placeholders when incomplete', () => {
    const rows: LineupRow[] = [
      {
        fixture_id: 99,
        team_id: 10,
        player_id: 77,
        type_id: 11,
        formation_field: '1:1',
        player: { id: 77, display_name: 'GK', jersey: 1, image_path: null },
      },
    ];
    const res = buildIdealFormationFromLineups(rows, 10);
    expect(res.players.length).toBe(11);
    const placeholders = res.players.filter((player) => player.isPlaceholder);
    expect(placeholders.length).toBeGreaterThan(0);
  });

  test('mirrors away positions using fixture home/away', () => {
    const rows: LineupRow[] = [
      {
        fixture_id: 101,
        team_id: 20,
        player_id: 1,
        type_id: 11,
        formation_field: '2:1',
        fixture: { home_team_id: 10, away_team_id: 20 },
        player: { id: 1, display_name: 'R', jersey: 2, image_path: null, captain: false },
      },
      {
        fixture_id: 101,
        team_id: 20,
        player_id: 2,
        type_id: 11,
        formation_field: '2:2',
        fixture: { home_team_id: 10, away_team_id: 20 },
        player: { id: 2, display_name: 'C', jersey: 3, image_path: null, captain: false },
      },
      {
        fixture_id: 101,
        team_id: 20,
        player_id: 3,
        type_id: 11,
        formation_field: '2:3',
        fixture: { home_team_id: 10, away_team_id: 20 },
        player: { id: 3, display_name: 'L', jersey: 4, image_path: null, captain: false },
      },
    ];

    const res = buildIdealFormationFromLineups(rows, 20);
    const right = res.players.find((p) => p.name === 'R');
    const left = res.players.find((p) => p.name === 'L');
    expect(right?.col).toBe(3);
    expect(left?.col).toBe(1);
  });

  test('does not mirror away rows with only two positions', () => {
    const rows: LineupRow[] = [
      {
        fixture_id: 202,
        team_id: 20,
        player_id: 1,
        type_id: 11,
        formation_field: '4:1',
        fixture: { home_team_id: 88, away_team_id: 20 },
        player: { id: 1, display_name: 'L', jersey: 7, image_path: null, captain: false },
      },
      {
        fixture_id: 202,
        team_id: 20,
        player_id: 2,
        type_id: 11,
        formation_field: '4:2',
        fixture: { home_team_id: 88, away_team_id: 20 },
        player: { id: 2, display_name: 'R', jersey: 11, image_path: null, captain: false },
      },
    ];

    const res = buildIdealFormationFromLineups(rows, 20);
    const left = res.players.find((player) => player.name === 'L');
    const right = res.players.find((player) => player.name === 'R');
    expect(left?.row).toBe(4);
    expect(left?.col).toBe(1);
    expect(right?.row).toBe(4);
    expect(right?.col).toBe(2);
  });
});
