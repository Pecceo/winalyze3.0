import type { MatchData } from '../types';
import { calculateLineStats, getNumericStatValue } from '../utils/compute';

test('getNumericStatValue parses total from "N (a + b)"', () => {
  const match: MatchData = {
    id: 1,
    date: '2024-01-01T00:00:00Z',
    home_team_id: 10,
    away_team_id: 20,
    home_team: { name: 'A', logo: '' },
    away_team: { name: 'B', logo: '' },
    match_statistics: { shots_home: 6, shots_away: 21 },
  };
  const stat = getNumericStatValue({
    match,
    teamId: '10',
    statType: 'Tiri Totali',
    mode: 'U/O Partita',
    locationFilter: 'Tutte',
    isAwayStats: false,
    homeTeamId: '10',
    awayTeamId: '20',
  });
  expect(stat).toBe(27);
});

test('calculateLineStats counts above threshold', () => {
  const matches: MatchData[] = [
    {
      id: 1,
      date: '2024-01-01T00:00:00Z',
      home_team_id: 10,
      away_team_id: 20,
      home_team: { name: 'A', logo: '' },
      away_team: { name: 'B', logo: '' },
      match_statistics: { shots_home: 6, shots_away: 21 },
    },
    {
      id: 2,
      date: '2024-01-01T00:00:00Z',
      home_team_id: 20,
      away_team_id: 10,
      home_team: { name: 'B', logo: '' },
      away_team: { name: 'A', logo: '' },
      match_statistics: { shots_home: 5, shots_away: 5 },
    },
  ];

  const res = calculateLineStats(matches, {
    teamId: '10',
    statType: 'Tiri Totali',
    mode: 'U/O Partita',
    locationFilter: 'Tutte',
    isAwayStats: false,
    homeTeamId: '10',
    awayTeamId: '20',
    lineThreshold: 10,
  });

  expect(res.total).toBe(2);
  expect(res.exceeded).toBe(1);
  expect(res.percentage).toBe(50);
});
