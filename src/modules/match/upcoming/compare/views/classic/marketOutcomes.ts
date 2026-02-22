import {
  probabilityForSelection,
  toPercent,
  type ClassicMarketOutcome,
} from '@/modules/match/upcoming/classic';
import type {
  ClassicMarketKey,
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

export function withProbability(
  matrix: number[][],
  outcomes: Array<Omit<ClassicMarketOutcome, 'probability'>>,
): ClassicMarketOutcome[] {
  return outcomes.map((outcome) => ({
    ...outcome,
    probability: probabilityForSelection(matrix, outcome.selection),
  }));
}

type BuildPrimaryMarketOutcomesParams = {
  selectedMarket: ClassicMarketKey;
  modelMatrix: number[][];
  activeUoMatrix: number[][] | null;
  matchLine: ClassicMatchLinePreset;
  multigolLine: ClassicMultigolPreset;
  homeTeamName: string;
  awayTeamName: string;
};

export function buildPrimaryMarketOutcomes(
  params: BuildPrimaryMarketOutcomesParams,
): ClassicMarketOutcome[] {
  const {
    selectedMarket,
    modelMatrix,
    activeUoMatrix,
    matchLine,
    multigolLine,
    homeTeamName,
    awayTeamName,
  } = params;

  if (selectedMarket === 'one_x_two') {
    return withProbability(modelMatrix, [
      { id: '1', label: '1', selection: { market: 'one_x_two', pick: 'home' } },
      { id: 'x', label: 'X', selection: { market: 'one_x_two', pick: 'draw' } },
      { id: '2', label: '2', selection: { market: 'one_x_two', pick: 'away' } },
    ]);
  }

  if (selectedMarket === 'double_chance') {
    return withProbability(modelMatrix, [
      { id: '1x', label: '1X', selection: { market: 'double_chance', pick: '1x' } },
      { id: '12', label: '12', selection: { market: 'double_chance', pick: '12' } },
      { id: 'x2', label: 'X2', selection: { market: 'double_chance', pick: 'x2' } },
    ]);
  }

  if (selectedMarket === 'dnb') {
    return withProbability(modelMatrix, [
      { id: 'dnb-home', label: '1', selection: { market: 'dnb', pick: 'home' } },
      { id: 'dnb-away', label: '2', selection: { market: 'dnb', pick: 'away' } },
    ]);
  }

  if (selectedMarket === 'uo_match') {
    if (!activeUoMatrix) return [];
    return withProbability(modelMatrix, [
      {
        id: `uo-match-over-${matchLine}`,
        label: `Over ${matchLine}`,
        selection: { market: 'uo_match', pick: 'over', line: matchLine },
      },
      {
        id: `uo-match-under-${matchLine}`,
        label: `Under ${matchLine}`,
        selection: { market: 'uo_match', pick: 'under', line: matchLine },
      },
    ]).map((outcome) => ({
      ...outcome,
      probability: probabilityForSelection(activeUoMatrix, outcome.selection),
    }));
  }

  if (selectedMarket === 'combo_chance') {
    return [];
  }

  if (selectedMarket === 'multigol_team') {
    return withProbability(modelMatrix, [
      {
        id: `multigol-team-home-${multigolLine}`,
        label: `${homeTeamName} ${multigolLine}`,
        selection: { market: 'multigol_team', side: 'home', range: multigolLine },
      },
      {
        id: `multigol-team-away-${multigolLine}`,
        label: `${awayTeamName} ${multigolLine}`,
        selection: { market: 'multigol_team', side: 'away', range: multigolLine },
      },
    ]);
  }

  return [];
}

type FirstHalfOutcomesParams = {
  selectedMarket: ClassicMarketKey;
  firstHalfMatrix: number[][] | null;
};

export function buildOneXTwoFirstHalfOutcomes(
  params: FirstHalfOutcomesParams,
): ClassicMarketOutcome[] {
  const { selectedMarket, firstHalfMatrix } = params;
  if (!firstHalfMatrix || selectedMarket !== 'one_x_two') return [];
  return withProbability(firstHalfMatrix, [
    { id: '1-1h', label: '1', selection: { market: 'one_x_two', pick: 'home' } },
    { id: 'x-1h', label: 'X', selection: { market: 'one_x_two', pick: 'draw' } },
    { id: '2-1h', label: '2', selection: { market: 'one_x_two', pick: 'away' } },
  ]);
}

export function buildDoubleChanceFirstHalfOutcomes(
  params: FirstHalfOutcomesParams,
): ClassicMarketOutcome[] {
  const { selectedMarket, firstHalfMatrix } = params;
  if (!firstHalfMatrix || selectedMarket !== 'double_chance') return [];
  return withProbability(firstHalfMatrix, [
    { id: '1x-1h', label: '1X', selection: { market: 'double_chance', pick: '1x' } },
    { id: '12-1h', label: '12', selection: { market: 'double_chance', pick: '12' } },
    { id: 'x2-1h', label: 'X2', selection: { market: 'double_chance', pick: 'x2' } },
  ]);
}

type BttsProbabilitiesParams = {
  selectedMarket: ClassicMarketKey;
  modelMatrix: number[][];
};

export function buildBttsProbabilities(
  params: BttsProbabilitiesParams,
): { yes: number; no: number } | null {
  const { selectedMarket, modelMatrix } = params;
  if (selectedMarket !== 'btts') return null;
  const yes = toPercent(probabilityForSelection(modelMatrix, { market: 'btts', pick: 'yes' }));
  const no = toPercent(probabilityForSelection(modelMatrix, { market: 'btts', pick: 'no' }));
  return { yes, no };
}

type MultigolMatchProbabilitiesParams = {
  selectedMarket: ClassicMarketKey;
  modelMatrix: number[][];
  multigolLine: ClassicMultigolPreset;
};

export function buildMultigolMatchProbabilities(
  params: MultigolMatchProbabilitiesParams,
): { yes: number; no: number } | null {
  const { selectedMarket, modelMatrix, multigolLine } = params;
  if (selectedMarket !== 'multigol_match') return null;
  const yes = toPercent(
    probabilityForSelection(modelMatrix, {
      market: 'multigol_match',
      range: multigolLine,
    }),
  );
  const no = Math.max(0, 100 - yes);
  return { yes, no };
}

type UoTeamProbabilitiesParams = {
  selectedMarket: ClassicMarketKey;
  activeUoMatrix: number[][] | null;
  teamLine: ClassicTeamLinePreset;
};

export function buildUoTeamProbabilities(params: UoTeamProbabilitiesParams): {
  homeUnder: number;
  homeOver: number;
  awayUnder: number;
  awayOver: number;
} | null {
  const { selectedMarket, activeUoMatrix, teamLine } = params;
  if (selectedMarket !== 'uo_team') return null;
  if (!activeUoMatrix) return null;

  const homeUnder = toPercent(
    probabilityForSelection(activeUoMatrix, {
      market: 'uo_team',
      side: 'home',
      pick: 'under',
      line: teamLine,
    }),
  );
  const homeOver = toPercent(
    probabilityForSelection(activeUoMatrix, {
      market: 'uo_team',
      side: 'home',
      pick: 'over',
      line: teamLine,
    }),
  );
  const awayUnder = toPercent(
    probabilityForSelection(activeUoMatrix, {
      market: 'uo_team',
      side: 'away',
      pick: 'under',
      line: teamLine,
    }),
  );
  const awayOver = toPercent(
    probabilityForSelection(activeUoMatrix, {
      market: 'uo_team',
      side: 'away',
      pick: 'over',
      line: teamLine,
    }),
  );

  return { homeUnder, homeOver, awayUnder, awayOver };
}
