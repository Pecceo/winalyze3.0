import { mc } from '@/modules/match/upcoming/compare/i18n/register';
import type { FilterMode } from '@/modules/match/upcoming/compare/types/filters';
import type {
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import type { ComboChanceOption, ComboOption, MarketOption } from './types';

export const FILTER_MODE_FIXED: FilterMode = 'tutte';

export const MATCH_LINES_FULL: ClassicMatchLinePreset[] = [0.5, 1.5, 2.5, 3.5, 4.5];
export const MATCH_LINES_FIRST_HALF: ClassicMatchLinePreset[] = [0.5, 1.5, 2.5];
export const TEAM_LINES_FULL: ClassicTeamLinePreset[] = [0.5, 1.5, 2.5, 3.5, 4.5];
export const TEAM_LINES_FIRST_HALF: ClassicTeamLinePreset[] = [0.5, 1.5];

export const MULTIGOL_LINES: ClassicMultigolPreset[] = [
  '1-2',
  '1-3',
  '1-4',
  '1-5',
  '1-6',
  '2-3',
  '2-4',
  '2-5',
  '2-6',
  '3-4',
  '3-5',
  '3-6',
  '4-6',
  '5-6',
];

export const MARKET_OPTIONS: MarketOption[] = [
  { key: 'one_x_two', title: '1X2', storyTop: '1X2' },
  {
    key: 'double_chance',
    title: mc('classic.markets.doubleChance', 'Doppia Chance'),
    storyTop: 'DC',
  },
  { key: 'dnb', title: 'DNB', storyTop: 'DNB' },
  { key: 'btts', title: 'BTTS', storyTop: 'BTTS' },
  { key: 'uo_match', title: 'U/O Partita', storyTop: 'U/O', storyBottom: 'Partita' },
  { key: 'uo_team', title: 'U/O Squadra', storyTop: 'U/O', storyBottom: 'Squadra' },
  {
    key: 'multigol_match',
    title: mc('classic.markets.multigolMatch', 'Multigol Partita'),
    storyTop: 'MG',
    storyBottom: 'Partita',
  },
  {
    key: 'multigol_team',
    title: mc('classic.markets.multigolTeam', 'Multigol Squadra'),
    storyTop: 'MG',
    storyBottom: 'Squadra',
  },
  { key: 'combo_base', title: 'Combo', storyTop: 'Combo' },
  { key: 'combo_chance', title: 'COMBO CHANCE', storyTop: 'C', storyBottom: 'Chance' },
];

export const COMBO_OPTIONS: ComboOption[] = [
  { key: 'c01_1x2_uo', label: '1X2 + U/O', requiresUoLine: 'ft' },
  { key: 'c02_1x2_segna_goal', label: '1X2 + Segna Goal', requiresSegnaSide: true },
  { key: 'c03_1x2_gng', label: '1X2 + Goal/NoGoal' },
  { key: 'c04_1x2_multigol', label: '1X2 + Multigol', requiresMultigolLine: true },
  { key: 'c05_uo1t_uo2t', label: 'U/O 1T + U/O 2T', requiresUoLine: '1t' },
  { key: 'c06_gng_uo', label: 'Goal/NoGoal + U/O', requiresUoLine: 'ft' },
  { key: 'c07_gng1t_2t', label: 'Goal/NoGoal 1T/2T' },
  { key: 'c08_dc_uo', label: 'DC + U/O', requiresUoLine: 'ft' },
  { key: 'c09_dc_gng', label: 'DC + Goal/NoGoal' },
  { key: 'c10_dc_multigol', label: 'DC + Multigol', requiresMultigolLine: true },
  { key: 'c11_dc_in_uo', label: 'DC IN Tempo X + U/O Tempo Y', requiresUoLine: 'ft' },
  { key: 'c12_dc_inout_uo', label: 'DC IN/OUT Tempo X + U/O Tempo Y', requiresUoLine: 'ft' },
  { key: 'c13_dc_out_uo', label: 'DC OUT Tempo X + U/O Tempo Y', requiresUoLine: 'ft' },
  { key: 'c14_1x2_uo_gng', label: '1X2 + U/O + GG/NG', requiresUoLine: 'ft' },
  { key: 'c15_partial_final_uo', label: 'Parziale/Finale + U/O', requiresUoLine: 'ft' },
  { key: 'c16_uo_home_away', label: 'U/O Casa + U/O Ospite', requiresUoLine: 'team' },
  { key: 'c17_1x2_1t_dc_ft', label: '1X2 1T + DC Finale' },
  { key: 'c18_dc_1t_1x2_ft', label: 'DC 1T + 1X2 Finale' },
  { key: 'c19_dc_1t_dc_ft', label: 'DC 1T + DC Finale' },
  { key: 'c20_1t_1x2_gng', label: 'Combo 1T: 1X2 + Goal/NoGoal' },
  { key: 'c21_1t_1x2_uo', label: 'Combo 1T: 1X2 + U/O', requiresUoLine: '1t' },
  { key: 'c22_2t_1x2_uo', label: 'Combo 2T: 1X2 + U/O', requiresUoLine: '2t' },
];

export const COMBO_CHANCE_OPTIONS: ComboChanceOption[] = [
  { key: 'cc_goal_or_over', label: 'Goal O Over', requiresUoLine: true },
  { key: 'cc_goal_or_under', label: 'Goal O Under', requiresUoLine: true },
  { key: 'cc_nogoal_or_over', label: 'NoGoal O Over', requiresUoLine: true },
  { key: 'cc_nogoal_or_under', label: 'NoGoal O Under', requiresUoLine: true },
  { key: 'cc_1_or_goal', label: '1 O Goal' },
  { key: 'cc_1_or_nogoal', label: '1 O NoGoal' },
  { key: 'cc_1_or_over', label: '1 O Over', requiresUoLine: true },
  { key: 'cc_1_or_under', label: '1 O Under', requiresUoLine: true },
  { key: 'cc_x_or_goal', label: 'X O Goal' },
  { key: 'cc_x_or_nogoal', label: 'X O NoGoal' },
  { key: 'cc_x_or_over', label: 'X O Over', requiresUoLine: true },
  { key: 'cc_x_or_under', label: 'X O Under', requiresUoLine: true },
  { key: 'cc_2_or_goal', label: '2 O Goal' },
  { key: 'cc_2_or_nogoal', label: '2 O NoGoal' },
  { key: 'cc_2_or_over', label: '2 O Over', requiresUoLine: true },
  { key: 'cc_2_or_under', label: '2 O Under', requiresUoLine: true },
  { key: 'cc_1_1t_or_1_ft', label: '1 1T O 1 Finale' },
  { key: 'cc_x_1t_or_x_ft', label: 'X 1T O X Finale' },
  { key: 'cc_2_1t_or_2_ft', label: '2 1T O 2 Finale' },
];

export const percentFormatter = (value: number) => `${value.toFixed(1)}%`;
