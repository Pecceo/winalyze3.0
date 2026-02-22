// File: src/modules/match/upcoming/classic/markets.ts
// Descrizione: Tassonomia mercati classici, probabilita da matrice Poisson e regole di settlement.

import type {
  ClassicComboKey,
  ClassicMarketKey,
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import { matrixProbability } from './poisson';

export type Settlement = 'win' | 'loss' | 'void';

export type TeamSide = 'home' | 'away';

export type ClassicSelection =
  | { market: 'one_x_two'; pick: 'home' | 'draw' | 'away' }
  | { market: 'double_chance'; pick: '1x' | 'x2' | '12' }
  | { market: 'dnb'; pick: 'home' | 'away' }
  | { market: 'btts'; pick: 'yes' | 'no' }
  | { market: 'uo_match'; pick: 'over' | 'under'; line: ClassicMatchLinePreset }
  | {
      market: 'uo_team';
      side: TeamSide;
      pick: 'over' | 'under';
      line: ClassicTeamLinePreset;
    }
  | { market: 'multigol_match'; range: ClassicMultigolPreset }
  | {
      market: 'multigol_team';
      side: TeamSide;
      range: ClassicMultigolPreset;
    }
  | {
      market: 'combo_base';
      combo: ClassicComboKey;
      side?: TeamSide;
    };

export type ClassicMarketOutcome = {
  id: string;
  label: string;
  selection: ClassicSelection;
  probability: number;
};

export const CLASSIC_MARKET_REGISTRY: ReadonlyArray<{ key: ClassicMarketKey; enabled: boolean }> = [
  { key: 'one_x_two', enabled: true },
  { key: 'double_chance', enabled: true },
  { key: 'dnb', enabled: true },
  { key: 'btts', enabled: true },
  { key: 'uo_match', enabled: true },
  { key: 'uo_team', enabled: true },
  { key: 'multigol_match', enabled: true },
  { key: 'multigol_team', enabled: true },
  { key: 'combo_base', enabled: true },
  { key: 'combo_chance', enabled: false },
] as const;

export const CLASSIC_MARKETS_PHASE2_PENDING = ['correct_score'] as const;

const isOver = (value: number, line: number) => value > line;
const parseMultigolRange = (range: ClassicMultigolPreset): { min: number; max: number } => {
  const [minRaw, maxRaw] = range.split('-');
  const min = Number(minRaw);
  const max = Number(maxRaw);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 0 };
  return { min, max };
};
const inMultigolRange = (value: number, range: ClassicMultigolPreset) => {
  const parsed = parseMultigolRange(range);
  return value >= parsed.min && value <= parsed.max;
};

export function probabilityForSelection(matrix: number[][], selection: ClassicSelection): number {
  return matrixProbability(matrix, (home, away) => {
    const total = home + away;

    switch (selection.market) {
      case 'one_x_two':
        if (selection.pick === 'home') return home > away;
        if (selection.pick === 'draw') return home === away;
        return away > home;

      case 'double_chance':
        if (selection.pick === '1x') return home >= away;
        if (selection.pick === 'x2') return away >= home;
        return home !== away;

      case 'dnb':
        if (home === away) return false;
        return selection.pick === 'home' ? home > away : away > home;

      case 'btts':
        return selection.pick === 'yes' ? home > 0 && away > 0 : home === 0 || away === 0;

      case 'uo_match': {
        const pass = isOver(total, selection.line);
        return selection.pick === 'over' ? pass : !pass;
      }

      case 'uo_team': {
        const sideGoals = selection.side === 'home' ? home : away;
        const pass = isOver(sideGoals, selection.line);
        return selection.pick === 'over' ? pass : !pass;
      }

      case 'multigol_match':
        return inMultigolRange(total, selection.range);

      case 'multigol_team': {
        const sideGoals = selection.side === 'home' ? home : away;
        return inMultigolRange(sideGoals, selection.range);
      }

      case 'combo_base': {
        if (selection.combo === 'team_or_draw_over_1_5') {
          const side = selection.side ?? 'home';
          const notLosing = side === 'home' ? home >= away : away >= home;
          return notLosing && total > 1.5;
        }
        if (selection.combo === 'team_win_over_1_5') {
          const side = selection.side ?? 'home';
          const winning = side === 'home' ? home > away : away > home;
          return winning && total > 1.5;
        }
        if (selection.combo === 'team_win_btts') {
          const side = selection.side ?? 'home';
          const winning = side === 'home' ? home > away : away > home;
          return winning && home > 0 && away > 0;
        }
        return home !== away && total > 1.5;
      }

      default:
        return false;
    }
  });
}

export function settleSelection(
  scoreHome: number,
  scoreAway: number,
  selection: ClassicSelection,
): Settlement {
  const total = scoreHome + scoreAway;

  switch (selection.market) {
    case 'one_x_two':
      if (selection.pick === 'home') return scoreHome > scoreAway ? 'win' : 'loss';
      if (selection.pick === 'draw') return scoreHome === scoreAway ? 'win' : 'loss';
      return scoreAway > scoreHome ? 'win' : 'loss';

    case 'double_chance':
      if (selection.pick === '1x') return scoreHome >= scoreAway ? 'win' : 'loss';
      if (selection.pick === 'x2') return scoreAway >= scoreHome ? 'win' : 'loss';
      return scoreHome !== scoreAway ? 'win' : 'loss';

    case 'dnb':
      if (scoreHome === scoreAway) return 'void';
      if (selection.pick === 'home') return scoreHome > scoreAway ? 'win' : 'loss';
      return scoreAway > scoreHome ? 'win' : 'loss';

    case 'btts': {
      const yes = scoreHome > 0 && scoreAway > 0;
      return selection.pick === 'yes' ? (yes ? 'win' : 'loss') : yes ? 'loss' : 'win';
    }

    case 'uo_match': {
      const over = isOver(total, selection.line);
      return selection.pick === 'over' ? (over ? 'win' : 'loss') : over ? 'loss' : 'win';
    }

    case 'uo_team': {
      const sideGoals = selection.side === 'home' ? scoreHome : scoreAway;
      const over = isOver(sideGoals, selection.line);
      return selection.pick === 'over' ? (over ? 'win' : 'loss') : over ? 'loss' : 'win';
    }

    case 'multigol_match':
      return inMultigolRange(total, selection.range) ? 'win' : 'loss';

    case 'multigol_team': {
      const sideGoals = selection.side === 'home' ? scoreHome : scoreAway;
      return inMultigolRange(sideGoals, selection.range) ? 'win' : 'loss';
    }

    case 'combo_base': {
      if (selection.combo === 'team_or_draw_over_1_5') {
        const side = selection.side ?? 'home';
        const notLosing = side === 'home' ? scoreHome >= scoreAway : scoreAway >= scoreHome;
        return notLosing && total > 1.5 ? 'win' : 'loss';
      }
      if (selection.combo === 'team_win_over_1_5') {
        const side = selection.side ?? 'home';
        const win = side === 'home' ? scoreHome > scoreAway : scoreAway > scoreHome;
        return win && total > 1.5 ? 'win' : 'loss';
      }
      if (selection.combo === 'team_win_btts') {
        const side = selection.side ?? 'home';
        const win = side === 'home' ? scoreHome > scoreAway : scoreAway > scoreHome;
        return win && scoreHome > 0 && scoreAway > 0 ? 'win' : 'loss';
      }
      return scoreHome !== scoreAway && total > 1.5 ? 'win' : 'loss';
    }

    default:
      return 'loss';
  }
}
