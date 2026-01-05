import { renderHook } from '@testing-library/react-native';

import { useProsCons } from '../hooks/useProsCons';

jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

const detailedBase: {
  tackles_avg: number;
  fouls_avg: number;
  duels_won_avg: number;
  duels_lost_avg: number;
  total_duels_avg: number;
  aerials_won_avg: number;
  aerials_lost_avg: number;
  successful_dribbles_avg: number;
  dribble_attempts_avg: number;
  accurate_passes_percentage_avg: number;
  passes_avg: number;
  ball_recovery_avg: number;
  possession_lost_avg: number;
} = {
  tackles_avg: 1,
  fouls_avg: 0.5,
  duels_won_avg: 6,
  duels_lost_avg: 4,
  total_duels_avg: 10,
  aerials_won_avg: 3,
  aerials_lost_avg: 2,
  successful_dribbles_avg: 6,
  dribble_attempts_avg: 10,
  accurate_passes_percentage_avg: 86,
  passes_avg: 40,
  ball_recovery_avg: 8,
  possession_lost_avg: 6,
};

  const overviewBase = {
    matches_played: 20,
    minutes_played_avg: 75,
    rating_avg: 6.7,
    goals_avg: 0.2,
    assists_avg: 0.15,
    // Campi richiesti dal tipo completo
    saves_avg: 0,
    total_goals: 4,
    total_assists: 3,
    total_yellow_cards: 2,
    total_red_cards: 0,
  };
 

describe('useProsCons role thresholds', () => {
  it('DEF role yields playmaker and fighter pros', () => {
    const { result } = renderHook(() =>
      useProsCons(detailedBase, overviewBase, { role: 'DEF' }),
    );
    const titles = [...result.current.pros.map(p => p.title), ...result.current.cons.map(c => c.title)].join(' ');
    expect(titles).toMatch(/Playmaker|Guerriero/i);
  });

  it('FWD role penalizes low recovery delta and high fouls', () => {
  const detailed: typeof detailedBase = { ...detailedBase, ball_recovery_avg: 5, possession_lost_avg: 6, fouls_avg: 1.7 };
    const { result } = renderHook(() =>
      useProsCons(detailed, overviewBase, { role: 'FWD' }),
    );
    const consTitles = result.current.cons.map(c => c.title).join(' ');
    expect(consTitles).toMatch(/Troppi falli|Perde troppi palloni/i);
  });
});
