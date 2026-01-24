import { renderHook } from '@testing-library/react-native';

import { useProsCons } from '../hooks/useProsCons';

jest.mock('../i18n/register', () => ({ psy: (_k: string, d?: string) => d ?? _k }));

const baseStats = {
  matches_played: 12,
  minutes_played_avg: 80,
  goals_avg: 0.55,
  assists_avg: 0.3,
  shots_total_avg: 3.0,
  shots_on_target_avg: 1.5,
  key_passes_avg: 1.6,
  accurate_passes_percentage_avg: 88,
  passes_avg: 45,
  passes_in_final_third_avg: 12,
  dribble_attempts_avg: 2.0,
  successful_dribbles_avg: 1.3,
  interceptions_avg: 2.0,
  tackles_avg: 2.0,
  tackles_won_avg: 1.4,
  duels_won_avg: 7,
  duels_lost_avg: 3,
  total_duels_avg: 10,
  aerials_won_avg: 3,
  aerials_lost_avg: 1,
  fouls_avg: 0.6,
  dribbled_past_avg: 0.5,
  clearances_avg: 4,
  long_balls_avg: 3,
  long_balls_won_avg: 2,
  backward_passes_avg: 8,
  possession_lost_avg: 8,
  ball_recovery_avg: 9,
  total_yellow_cards: 1,
  total_red_cards: 0,
};

describe('useProsCons role thresholds', () => {
  it('FWD role yields offensive pros', () => {
    const { result } = renderHook(() => useProsCons(baseStats, { role: 'FWD' }));
    expect(result.current.pros.length).toBeGreaterThan(0);
    expect(result.current.pros.length).toBeLessThanOrEqual(3);
  });

  it('high risk index yields a con', () => {
    const risky = { ...baseStats, possession_lost_avg: 20, passes_avg: 20 };
    const { result } = renderHook(() => useProsCons(risky, { role: 'MID' }));
    const consTitles = result.current.cons.map((c) => c.title).join(' ');
    expect(consTitles).toMatch(/Rischioso|Imprudente/i);
  });
});
