import type { MatchData } from '../types';
import {
  calculateLineStats,
  calculateWinStats,
  getCardTone,
  getNumericStatValue,
} from '../utils/compute';

const context = {
  teamId: '10',
  statType: 'Tiri Totali' as const,
  locationFilter: 'Tutte' as const,
  isAwayStats: false,
  homeTeamId: '10',
  awayTeamId: '20',
};

const match = (
  id: number,
  homeTeamId: number,
  awayTeamId: number,
  shotsHome: number | null,
  shotsAway: number | null,
): MatchData => ({
  id,
  date: '2024-01-01T00:00:00Z',
  home_team_id: homeTeamId,
  away_team_id: awayTeamId,
  home_team: { name: 'Home', logo: '' },
  away_team: { name: 'Away', logo: '' },
  match_statistics: { shots_home: shotsHome, shots_away: shotsAway },
});

const fixtures: MatchData[] = [
  match(1, 10, 20, 4, 1),
  match(2, 10, 20, 0, 1),
  match(3, 10, 20, null, 3),
  match(4, 20, 10, 2, 7),
  match(5, 10, 20, 2, 2),
];

describe('analysis null semantics', () => {
  it('keeps zero in Team U/O and excludes a null metric from its denominator', () => {
    const result = calculateLineStats(fixtures, {
      ...context,
      mode: 'U/O Squadra',
      lineThreshold: 2.5,
    });

    expect(result).toEqual({ exceeded: 2, total: 4, percentage: 50 });
  });

  it('excludes a fixture from Match U/O when either side of the statistic is null', () => {
    const result = calculateLineStats(fixtures, {
      ...context,
      mode: 'U/O Partita',
      lineThreshold: 4.5,
    });

    expect(result).toEqual({ exceeded: 2, total: 4, percentage: 50 });
    expect(
      getNumericStatValue({ ...context, mode: 'U/O Partita', match: fixtures[2]! }),
    ).toBeNull();
  });

  it('excludes null pairs from the statistical 1X2 comparison while retaining zero pairs', () => {
    expect(calculateWinStats(fixtures, '10', 'Tiri Totali')).toEqual({
      wins: 2,
      total: 4,
      percentage: 50,
    });
    expect(getCardTone(fixtures[2]!, { ...context, mode: '1X2', lineValue: undefined })).toBe(
      'neutral',
    );
  });
});
