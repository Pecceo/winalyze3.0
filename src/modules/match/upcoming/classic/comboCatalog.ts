import type {
  ClassicComboChanceMarketKey,
  ClassicComboMarketKey,
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import type { TeamSide } from './markets';

export type ComboUoLineMode = 'ft' | '1t' | '2t' | 'team';

export type ComboMarketOption = {
  key: ClassicComboMarketKey;
  label: string;
  requiresUoLine?: ComboUoLineMode;
  requiresMultigolLine?: boolean;
  requiresSegnaSide?: boolean;
  requiresHalfTimeData: boolean;
};

export type ComboChanceMarketOption = {
  key: ClassicComboChanceMarketKey;
  label: string;
  requiresUoLine?: boolean;
  requiresHalfTimeData: boolean;
};

export type BuildComboOutcomeDefinitionsParams = {
  comboKey: ClassicComboMarketKey;
  comboLine: ClassicMatchLinePreset;
  comboTeamLine: ClassicTeamLinePreset;
  multigolLine: ClassicMultigolPreset;
  segnaSide: TeamSide;
  homeLabel: string;
  awayLabel: string;
};

export type BuildComboChanceOutcomeDefinitionsParams = {
  comboChanceKey: ClassicComboChanceMarketKey;
  comboLine: ClassicMatchLinePreset;
};

export const CLASSIC_COMBO_MARKET_OPTIONS: readonly [ComboMarketOption, ...ComboMarketOption[]] = [
  // 1X2 group
  { key: 'c01_1x2_uo', label: '1X2 + U/O', requiresUoLine: 'ft', requiresHalfTimeData: false },
  {
    key: 'c02_1x2_segna_goal',
    label: '1X2 + Segna Goal',
    requiresSegnaSide: true,
    requiresHalfTimeData: false,
  },
  { key: 'c03_1x2_gng', label: '1X2 + Goal/NoGoal', requiresHalfTimeData: false },
  {
    key: 'c04_1x2_multigol',
    label: '1X2 + Multigol',
    requiresMultigolLine: true,
    requiresHalfTimeData: false,
  },
  {
    key: 'c14_1x2_uo_gng',
    label: '1X2 + U/O + GG/NG',
    requiresUoLine: 'ft',
    requiresHalfTimeData: false,
  },

  // U/O + goal group
  {
    key: 'c06_gng_uo',
    label: 'Goal/NoGoal + U/O',
    requiresUoLine: 'ft',
    requiresHalfTimeData: false,
  },
  {
    key: 'c05_uo1t_uo2t',
    label: 'U/O 1T + U/O 2T',
    requiresUoLine: '1t',
    requiresHalfTimeData: true,
  },
  { key: 'c07_gng1t_2t', label: 'Goal/NoGoal 1T/2T', requiresHalfTimeData: true },
  {
    key: 'c16_uo_home_away',
    label: 'U/O Casa + U/O Ospite',
    requiresUoLine: 'team',
    requiresHalfTimeData: false,
  },

  // DC group
  { key: 'c08_dc_uo', label: 'DC + U/O', requiresUoLine: 'ft', requiresHalfTimeData: false },
  { key: 'c09_dc_gng', label: 'DC + Goal/NoGoal', requiresHalfTimeData: false },
  {
    key: 'c10_dc_multigol',
    label: 'DC + Multigol',
    requiresMultigolLine: true,
    requiresHalfTimeData: false,
  },
  {
    key: 'c11_dc_in_uo',
    label: 'DC IN Tempo X + U/O Tempo Y',
    requiresUoLine: 'ft',
    requiresHalfTimeData: true,
  },
  {
    key: 'c12_dc_inout_uo',
    label: 'DC IN/OUT Tempo X + U/O Tempo Y',
    requiresUoLine: 'ft',
    requiresHalfTimeData: true,
  },
  {
    key: 'c13_dc_out_uo',
    label: 'DC OUT Tempo X + U/O Tempo Y',
    requiresUoLine: 'ft',
    requiresHalfTimeData: true,
  },

  // 1T/FT/2T cross group
  { key: 'c17_1x2_1t_dc_ft', label: '1X2 1T + DC Finale', requiresHalfTimeData: true },
  { key: 'c18_dc_1t_1x2_ft', label: 'DC 1T + 1X2 Finale', requiresHalfTimeData: true },
  { key: 'c19_dc_1t_dc_ft', label: 'DC 1T + DC Finale', requiresHalfTimeData: true },
  { key: 'c20_1t_1x2_gng', label: 'Combo 1T: 1X2 + Goal/NoGoal', requiresHalfTimeData: true },
  {
    key: 'c21_1t_1x2_uo',
    label: 'Combo 1T: 1X2 + U/O',
    requiresUoLine: '1t',
    requiresHalfTimeData: true,
  },
  {
    key: 'c22_2t_1x2_uo',
    label: 'Combo 2T: 1X2 + U/O',
    requiresUoLine: '2t',
    requiresHalfTimeData: true,
  },

  // Partial/final group
  {
    key: 'c15_partial_final_uo',
    label: 'Parziale/Finale + U/O',
    requiresUoLine: 'ft',
    requiresHalfTimeData: true,
  },
];

export const CLASSIC_COMBO_CHANCE_OPTIONS: readonly [
  ComboChanceMarketOption,
  ...ComboChanceMarketOption[],
] = [
  // Goal/NoGoal + O/U
  {
    key: 'cc_goal_or_over',
    label: 'Goal O Over',
    requiresUoLine: true,
    requiresHalfTimeData: false,
  },
  {
    key: 'cc_goal_or_under',
    label: 'Goal O Under',
    requiresUoLine: true,
    requiresHalfTimeData: false,
  },
  {
    key: 'cc_nogoal_or_over',
    label: 'NoGoal O Over',
    requiresUoLine: true,
    requiresHalfTimeData: false,
  },
  {
    key: 'cc_nogoal_or_under',
    label: 'NoGoal O Under',
    requiresUoLine: true,
    requiresHalfTimeData: false,
  },

  // 1 O *
  { key: 'cc_1_or_goal', label: '1 O Goal', requiresHalfTimeData: false },
  { key: 'cc_1_or_nogoal', label: '1 O NoGoal', requiresHalfTimeData: false },
  { key: 'cc_1_or_over', label: '1 O Over', requiresUoLine: true, requiresHalfTimeData: false },
  { key: 'cc_1_or_under', label: '1 O Under', requiresUoLine: true, requiresHalfTimeData: false },

  // X O *
  { key: 'cc_x_or_goal', label: 'X O Goal', requiresHalfTimeData: false },
  { key: 'cc_x_or_nogoal', label: 'X O NoGoal', requiresHalfTimeData: false },
  { key: 'cc_x_or_over', label: 'X O Over', requiresUoLine: true, requiresHalfTimeData: false },
  { key: 'cc_x_or_under', label: 'X O Under', requiresUoLine: true, requiresHalfTimeData: false },

  // 2 O *
  { key: 'cc_2_or_goal', label: '2 O Goal', requiresHalfTimeData: false },
  { key: 'cc_2_or_nogoal', label: '2 O NoGoal', requiresHalfTimeData: false },
  { key: 'cc_2_or_over', label: '2 O Over', requiresUoLine: true, requiresHalfTimeData: false },
  { key: 'cc_2_or_under', label: '2 O Under', requiresUoLine: true, requiresHalfTimeData: false },

  // 1T O FT
  { key: 'cc_1_1t_or_1_ft', label: '1 1T O 1 Finale', requiresHalfTimeData: true },
  { key: 'cc_x_1t_or_x_ft', label: 'X 1T O X Finale', requiresHalfTimeData: true },
  { key: 'cc_2_1t_or_2_ft', label: '2 1T O 2 Finale', requiresHalfTimeData: true },
];

export const DEFAULT_COMBO_MARKET_KEY = CLASSIC_COMBO_MARKET_OPTIONS[0].key;
export const DEFAULT_COMBO_CHANCE_MARKET_KEY = CLASSIC_COMBO_CHANCE_OPTIONS[0].key;
