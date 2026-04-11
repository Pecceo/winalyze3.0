import { useProsCons } from '../hooks/useProsCons';

jest.mock('../i18n/register', () => ({ psy: (_k: string, d?: string) => d ?? _k }));

const baseStats = {
  matches_played: 12,
  minutes_played_avg: 80,
  goals_avg: 0.55,
  expected_goals_avg: 0.48,
  assists_avg: 0.3,
  expected_assists_avg: 0.22,
  shots_total_avg: 3.0,
  shots_on_target_avg: 1.5,
  shots_off_target_avg: 1.0,
  key_passes_avg: 1.6,
  big_chances_created_avg: 0.5,
  big_chances_missed_avg: 0.1,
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
  dispossessed_avg: 0.8,
  backward_passes_avg: 8,
  possession_lost_avg: 8,
  ball_recovery_avg: 9,
  saves_avg: 4,
  cleansheets_avg: 0.4,
  goals_conceded_avg: 0.8,
  expected_goals_prevented_avg: 0.15,
  total_yellow_cards: 1,
  total_red_cards: 0,
};

describe('useProsCons role thresholds', () => {
  it('returns goalkeeper-specific insights for eligible keepers', () => {
    const result = useProsCons(baseStats, { role: 'GK' });
    expect(result.meta.emptyReason).toBeUndefined();
    expect(result.pros.length).toBeGreaterThan(0);
    expect(result.pros[0]?.title).toMatch(/porta|pali|impostazione/i);
  });

  it('uses a stricter ball-security con instead of the old imprudent rule', () => {
    const risky = {
      ...baseStats,
      goals_avg: 0.05,
      expected_goals_avg: 0.08,
      assists_avg: 0.04,
      expected_assists_avg: 0.05,
      key_passes_avg: 0.4,
      passes_avg: 28,
      accurate_passes_percentage_avg: 69,
      possession_lost_avg: 18,
      dispossessed_avg: 3.4,
      ball_recovery_avg: 2,
    };

    const result = useProsCons(risky, { role: 'MID' });
    const consTitles = result.cons.map((item) => item.title).join(' ');
    expect(consTitles).toMatch(/Gestione palla fragile|Impreciso/i);
    expect(consTitles).not.toMatch(/Imprudente/i);
  });

  it('falls back to dribble volume when attempts are missing or zero', () => {
    const noAttempts = {
      ...baseStats,
      dribble_attempts_avg: 0,
      successful_dribbles_avg: 1.7,
      goals_avg: 0.12,
      expected_goals_avg: 0.18,
      assists_avg: 0.08,
      expected_assists_avg: 0.06,
      key_passes_avg: 0.5,
    };

    const result = useProsCons(noAttempts, { role: 'FWD' });
    const dribblePro = result.pros.find((item) => /Dribbling utile/i.test(item.title));
    expect(dribblePro).toBeDefined();
    expect(dribblePro?.evidence).toMatch(/tentativi non disponibili/i);
  });

  it('does not surface zero xA in creator evidence', () => {
    const creator = {
      ...baseStats,
      assists_avg: 0.25,
      expected_assists_avg: 0,
      key_passes_avg: 2.3,
      big_chances_created_avg: 0.46,
      goals_avg: 0.1,
      expected_goals_avg: 0,
    };

    const result = useProsCons(creator, { role: 'FWD' });
    const creatorPro = result.pros.find((item) => /Creatore/i.test(item.title));
    expect(creatorPro).toBeDefined();
    expect(creatorPro?.evidence).toMatch(/key pass/i);
    expect(creatorPro?.evidence).not.toMatch(/xA/i);
  });

  it('surfaces insufficient sample metadata when minutes are too low', () => {
    const limited = {
      ...baseStats,
      matches_played: 4,
      minutes_played_avg: 24,
    };

    const result = useProsCons(limited, { role: 'DEF' });
    expect(result.pros).toHaveLength(0);
    expect(result.cons).toHaveLength(0);
    expect(result.meta.emptyReason).toBe('insufficient_sample');
  });
});
