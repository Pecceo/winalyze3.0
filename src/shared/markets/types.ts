// File: src/shared/markets/types.ts
// Descrizione: Tipi condivisi per la selezione famiglia mercati e tassonomia mercati classici.

export type MarketFamily = 'statistics' | 'classic';

export type ClassicMarketKey =
  | 'one_x_two'
  | 'double_chance'
  | 'dnb'
  | 'btts'
  | 'uo_match'
  | 'uo_team'
  | 'multigol_match'
  | 'multigol_team'
  | 'combo_base'
  | 'combo_chance';

export type ClassicComboMarketKey =
  | 'c01_1x2_uo'
  | 'c02_1x2_segna_goal'
  | 'c03_1x2_gng'
  | 'c04_1x2_multigol'
  | 'c05_uo1t_uo2t'
  | 'c06_gng_uo'
  | 'c07_gng1t_2t'
  | 'c08_dc_uo'
  | 'c09_dc_gng'
  | 'c10_dc_multigol'
  | 'c11_dc_in_uo'
  | 'c12_dc_inout_uo'
  | 'c13_dc_out_uo'
  | 'c14_1x2_uo_gng'
  | 'c15_partial_final_uo'
  | 'c16_uo_home_away'
  | 'c17_1x2_1t_dc_ft'
  | 'c18_dc_1t_1x2_ft'
  | 'c19_dc_1t_dc_ft'
  | 'c20_1t_1x2_gng'
  | 'c21_1t_1x2_uo'
  | 'c22_2t_1x2_uo';

export type ClassicComboChanceMarketKey =
  | 'cc_goal_or_over'
  | 'cc_goal_or_under'
  | 'cc_nogoal_or_over'
  | 'cc_nogoal_or_under'
  | 'cc_1_or_goal'
  | 'cc_1_or_nogoal'
  | 'cc_1_or_over'
  | 'cc_1_or_under'
  | 'cc_x_or_goal'
  | 'cc_x_or_nogoal'
  | 'cc_x_or_over'
  | 'cc_x_or_under'
  | 'cc_2_or_goal'
  | 'cc_2_or_nogoal'
  | 'cc_2_or_over'
  | 'cc_2_or_under'
  | 'cc_1_1t_or_1_ft'
  | 'cc_x_1t_or_x_ft'
  | 'cc_2_1t_or_2_ft';

export type ClassicComboOutcomeId = string;

/** @deprecated Use `ClassicComboMarketKey`. */
export type ClassicComboKey = ClassicComboMarketKey;

export type ClassicMatchLinePreset = 0.5 | 1.5 | 2.5 | 3.5 | 4.5;
export type ClassicTeamLinePreset = 0.5 | 1.5 | 2.5 | 3.5 | 4.5;
export type ClassicMultigolPreset =
  | '1-2'
  | '1-3'
  | '1-4'
  | '1-5'
  | '1-6'
  | '2-3'
  | '2-4'
  | '2-5'
  | '2-6'
  | '3-4'
  | '3-5'
  | '3-6'
  | '4-6'
  | '5-6';
export type ClassicLinePreset = ClassicMatchLinePreset | ClassicTeamLinePreset;
