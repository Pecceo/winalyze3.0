import {
  CLASSIC_COMBO_CHANCE_OPTIONS,
  CLASSIC_COMBO_MARKET_OPTIONS,
} from '@/modules/match/upcoming/classic';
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

export const COMBO_OPTIONS: ComboOption[] = [...CLASSIC_COMBO_MARKET_OPTIONS];

export const COMBO_CHANCE_OPTIONS: ComboChanceOption[] = [...CLASSIC_COMBO_CHANCE_OPTIONS];

export const percentFormatter = (value: number) => `${value.toFixed(1)}%`;
