import type { TeamSide } from '@/modules/match/upcoming/classic';
import type {
  ClassicMarketKey,
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

export type TeamInfo = { name: string; logo: string };

export type ClassicCompareViewProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
};

export type UoPeriod = 'full' | 'first_half';

export type MarketOption = {
  key: ClassicMarketKey;
  title: string;
  storyTop: string;
  storyBottom?: string;
};

export type ComboMarketKey =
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

export type ComboOption = {
  key: ComboMarketKey;
  label: string;
  requiresUoLine?: 'ft' | '1t' | '2t' | 'team';
  requiresMultigolLine?: boolean;
  requiresSegnaSide?: boolean;
};

export type ComboChanceMarketKey =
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

export type ComboChanceOption = {
  key: ComboChanceMarketKey;
  label: string;
  requiresUoLine?: boolean;
};

export type ComboScoreState = {
  h1: number;
  a1: number;
  h2: number;
  a2: number;
  hf: number;
  af: number;
};

export type ComboOutcomeDefinition = {
  id: string;
  label: string;
  predicate: (state: ComboScoreState) => boolean;
};

export type BuildComboOutcomeDefinitionsParams = {
  comboKey: ComboMarketKey;
  comboLine: ClassicMatchLinePreset;
  comboTeamLine: ClassicTeamLinePreset;
  multigolLine: ClassicMultigolPreset;
  segnaSide: TeamSide;
  homeLabel: string;
  awayLabel: string;
};

export type BuildComboChanceOutcomeDefinitionsParams = {
  comboChanceKey: ComboChanceMarketKey;
  comboLine: ClassicMatchLinePreset;
};
