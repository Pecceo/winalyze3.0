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

export type ClassicComboKey =
  | 'team_or_draw_over_1_5'
  | 'team_win_over_1_5'
  | 'team_win_btts'
  | 'no_draw_over_1_5';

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
