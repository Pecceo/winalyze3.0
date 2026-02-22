import type { ClassicComboOutcomeId, ClassicMultigolPreset } from '@/shared/markets/types';

import type {
  BuildComboChanceOutcomeDefinitionsParams,
  BuildComboOutcomeDefinitionsParams,
} from './comboCatalog';

export type ComboScoreState = {
  h1: number;
  a1: number;
  h2: number;
  a2: number;
  hf: number;
  af: number;
};

export type ComboOutcomeDefinition = {
  id: ClassicComboOutcomeId;
  label: string;
  predicate: (state: ComboScoreState) => boolean;
};

export type ComboSettlement = 'win' | 'loss' | 'void';

type ComboScoreInput = {
  scoreHome: number | null | undefined;
  scoreAway: number | null | undefined;
  htHome: number | null | undefined;
  htAway: number | null | undefined;
};

const oneXtwoResult = (home: number, away: number) => (home > away ? '1' : home < away ? '2' : 'X');

const dcResult = (pick: '1x' | 'x2' | '12', home: number, away: number) => {
  if (pick === '1x') return home >= away;
  if (pick === 'x2') return away >= home;
  return home !== away;
};

const isGoalNoGoalYes = (home: number, away: number) => home > 0 && away > 0;
const isOver = (value: number, line: number) => value > line;

const parseRange = (range: ClassicMultigolPreset) => {
  const [minRaw, maxRaw] = range.split('-');
  const min = Number(minRaw);
  const max = Number(maxRaw);
  return { min, max };
};

const inRange = (value: number, range: ClassicMultigolPreset) => {
  const parsed = parseRange(range);
  return value >= parsed.min && value <= parsed.max;
};

const normalizeScore = (value: number | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0 || !Number.isInteger(numeric)) return null;
  return numeric;
};

const hasCoherentHalfTimeScore = (params: ComboScoreInput) => {
  const scoreHome = normalizeScore(params.scoreHome);
  const scoreAway = normalizeScore(params.scoreAway);
  const htHome = normalizeScore(params.htHome);
  const htAway = normalizeScore(params.htAway);
  if (scoreHome === null || scoreAway === null || htHome === null || htAway === null) return false;
  return htHome <= scoreHome && htAway <= scoreAway;
};

export function buildComboScoreState(params: ComboScoreInput): ComboScoreState | null {
  if (!hasCoherentHalfTimeScore(params)) return null;

  const scoreHome = normalizeScore(params.scoreHome);
  const scoreAway = normalizeScore(params.scoreAway);
  const htHome = normalizeScore(params.htHome);
  const htAway = normalizeScore(params.htAway);
  if (scoreHome === null || scoreAway === null || htHome === null || htAway === null) return null;

  return {
    h1: htHome,
    a1: htAway,
    h2: scoreHome - htHome,
    a2: scoreAway - htAway,
    hf: scoreHome,
    af: scoreAway,
  };
}

export function buildFullTimeOnlyComboScoreState(
  scoreHome: number,
  scoreAway: number,
): ComboScoreState | null {
  const normalizedHome = normalizeScore(scoreHome);
  const normalizedAway = normalizeScore(scoreAway);
  if (normalizedHome === null || normalizedAway === null) return null;
  return {
    h1: 0,
    a1: 0,
    h2: normalizedHome,
    a2: normalizedAway,
    hf: normalizedHome,
    af: normalizedAway,
  };
}

export function computeComboProbability(
  firstHalfMatrix: number[][],
  secondHalfMatrix: number[][],
  predicate: (state: ComboScoreState) => boolean,
): number {
  let probability = 0;
  for (let h1 = 0; h1 < firstHalfMatrix.length; h1 += 1) {
    const row1 = firstHalfMatrix[h1];
    if (!row1) continue;
    for (let a1 = 0; a1 < row1.length; a1 += 1) {
      const p1 = row1[a1] ?? 0;
      if (p1 <= 0) continue;
      for (let h2 = 0; h2 < secondHalfMatrix.length; h2 += 1) {
        const row2 = secondHalfMatrix[h2];
        if (!row2) continue;
        for (let a2 = 0; a2 < row2.length; a2 += 1) {
          const p2 = row2[a2] ?? 0;
          if (p2 <= 0) continue;
          const state: ComboScoreState = {
            h1,
            a1,
            h2,
            a2,
            hf: h1 + h2,
            af: a1 + a2,
          };
          if (predicate(state)) {
            probability += p1 * p2;
          }
        }
      }
    }
  }
  return probability;
}

export function settleComboOutcome(params: {
  outcome: ComboOutcomeDefinition;
  scoreHome: number | null | undefined;
  scoreAway: number | null | undefined;
  htHome: number | null | undefined;
  htAway: number | null | undefined;
  requiresHalfTimeData: boolean;
}): ComboSettlement {
  const normalizedHome = normalizeScore(params.scoreHome);
  const normalizedAway = normalizeScore(params.scoreAway);
  if (normalizedHome === null || normalizedAway === null) return 'void';

  const halfTimeState = buildComboScoreState({
    scoreHome: normalizedHome,
    scoreAway: normalizedAway,
    htHome: params.htHome,
    htAway: params.htAway,
  });

  if (params.requiresHalfTimeData && !halfTimeState) return 'void';

  const scoreState =
    halfTimeState ?? buildFullTimeOnlyComboScoreState(normalizedHome, normalizedAway);
  if (!scoreState) return 'void';

  return params.outcome.predicate(scoreState) ? 'win' : 'loss';
}

export function buildComboOutcomeDefinitions(
  params: BuildComboOutcomeDefinitionsParams,
): ComboOutcomeDefinition[] {
  const { comboKey, comboLine, comboTeamLine, multigolLine, segnaSide, homeLabel, awayLabel } =
    params;

  const pick1x2 = ['1', 'X', '2'] as const;
  const pickDc = ['1x', '12', 'x2'] as const;
  const underOver = ['Under', 'Over'] as const;
  const yesNo = ['Goal', 'NoGoal'] as const;

  const defs: ComboOutcomeDefinition[] = [];

  if (comboKey === 'c01_1x2_uo') {
    pick1x2.forEach((res) => {
      underOver.forEach((uo) => {
        defs.push({
          id: `${comboKey}-${res}-${uo}`,
          label: `${res} + ${uo}`,
          predicate: (s) =>
            oneXtwoResult(s.hf, s.af) === res &&
            (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c02_1x2_segna_goal') {
    const sideName = segnaSide === 'home' ? homeLabel : awayLabel;
    pick1x2.forEach((res) => {
      defs.push({
        id: `${comboKey}-${res}-yes`,
        label: `${res} + ${sideName} Segna`,
        predicate: (s) =>
          oneXtwoResult(s.hf, s.af) === res && (segnaSide === 'home' ? s.hf > 0 : s.af > 0),
      });
      defs.push({
        id: `${comboKey}-${res}-no`,
        label: `${res} + ${sideName} No Goal`,
        predicate: (s) =>
          oneXtwoResult(s.hf, s.af) === res && (segnaSide === 'home' ? s.hf === 0 : s.af === 0),
      });
    });
    return defs;
  }

  if (comboKey === 'c03_1x2_gng') {
    pick1x2.forEach((res) => {
      yesNo.forEach((yn) => {
        defs.push({
          id: `${comboKey}-${res}-${yn}`,
          label: `${res} + ${yn}`,
          predicate: (s) =>
            oneXtwoResult(s.hf, s.af) === res &&
            (yn === 'Goal' ? isGoalNoGoalYes(s.hf, s.af) : !isGoalNoGoalYes(s.hf, s.af)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c04_1x2_multigol') {
    pick1x2.forEach((res) => {
      defs.push({
        id: `${comboKey}-${res}`,
        label: `${res} + MG ${multigolLine}`,
        predicate: (s) => oneXtwoResult(s.hf, s.af) === res && inRange(s.hf + s.af, multigolLine),
      });
    });
    return defs;
  }

  if (comboKey === 'c05_uo1t_uo2t') {
    underOver.forEach((uo1) => {
      underOver.forEach((uo2) => {
        defs.push({
          id: `${comboKey}-${uo1}-${uo2}`,
          label: `${uo1} + ${uo2}`,
          predicate: (s) =>
            (uo1 === 'Over' ? isOver(s.h1 + s.a1, comboLine) : !isOver(s.h1 + s.a1, comboLine)) &&
            (uo2 === 'Over' ? isOver(s.h2 + s.a2, comboLine) : !isOver(s.h2 + s.a2, comboLine)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c06_gng_uo') {
    yesNo.forEach((yn) => {
      underOver.forEach((uo) => {
        defs.push({
          id: `${comboKey}-${yn}-${uo}`,
          label: `${yn} + ${uo}`,
          predicate: (s) =>
            (yn === 'Goal' ? isGoalNoGoalYes(s.hf, s.af) : !isGoalNoGoalYes(s.hf, s.af)) &&
            (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c07_gng1t_2t') {
    yesNo.forEach((yn1) => {
      yesNo.forEach((yn2) => {
        defs.push({
          id: `${comboKey}-${yn1}-${yn2}`,
          label: `${yn1} + ${yn2}`,
          predicate: (s) =>
            (yn1 === 'Goal' ? isGoalNoGoalYes(s.h1, s.a1) : !isGoalNoGoalYes(s.h1, s.a1)) &&
            (yn2 === 'Goal' ? isGoalNoGoalYes(s.h2, s.a2) : !isGoalNoGoalYes(s.h2, s.a2)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c08_dc_uo') {
    pickDc.forEach((dc) => {
      underOver.forEach((uo) => {
        defs.push({
          id: `${comboKey}-${dc}-${uo}`,
          label: `${dc.toUpperCase()} + ${uo}`,
          predicate: (s) =>
            dcResult(dc, s.hf, s.af) &&
            (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c09_dc_gng') {
    pickDc.forEach((dc) => {
      yesNo.forEach((yn) => {
        defs.push({
          id: `${comboKey}-${dc}-${yn}`,
          label: `${dc.toUpperCase()} + ${yn}`,
          predicate: (s) =>
            dcResult(dc, s.hf, s.af) &&
            (yn === 'Goal' ? isGoalNoGoalYes(s.hf, s.af) : !isGoalNoGoalYes(s.hf, s.af)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c10_dc_multigol') {
    pickDc.forEach((dc) => {
      defs.push({
        id: `${comboKey}-${dc}`,
        label: `${dc.toUpperCase()} + MG ${multigolLine}`,
        predicate: (s) => dcResult(dc, s.hf, s.af) && inRange(s.hf + s.af, multigolLine),
      });
    });
    return defs;
  }

  if (comboKey === 'c11_dc_in_uo') {
    underOver.forEach((uo) => {
      defs.push({
        id: `${comboKey}-1x-${uo}`,
        label: `1X + ${uo}`,
        predicate: (s) =>
          s.h1 >= s.a1 &&
          (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
      });
      defs.push({
        id: `${comboKey}-2-${uo}`,
        label: `2 + ${uo}`,
        predicate: (s) =>
          s.a1 > s.h1 &&
          (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
      });
    });
    return defs;
  }

  if (comboKey === 'c12_dc_inout_uo') {
    underOver.forEach((uo) => {
      defs.push({
        id: `${comboKey}-12-${uo}`,
        label: `12 + ${uo}`,
        predicate: (s) =>
          s.h1 !== s.a1 &&
          (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
      });
      defs.push({
        id: `${comboKey}-x-${uo}`,
        label: `X + ${uo}`,
        predicate: (s) =>
          s.h1 === s.a1 &&
          (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
      });
    });
    return defs;
  }

  if (comboKey === 'c13_dc_out_uo') {
    underOver.forEach((uo) => {
      defs.push({
        id: `${comboKey}-x2-${uo}`,
        label: `X2 + ${uo}`,
        predicate: (s) =>
          s.a1 >= s.h1 &&
          (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
      });
      defs.push({
        id: `${comboKey}-1-${uo}`,
        label: `1 + ${uo}`,
        predicate: (s) =>
          s.h1 > s.a1 &&
          (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
      });
    });
    return defs;
  }

  if (comboKey === 'c14_1x2_uo_gng') {
    pick1x2.forEach((res) => {
      underOver.forEach((uo) => {
        yesNo.forEach((yn) => {
          defs.push({
            id: `${comboKey}-${res}-${uo}-${yn}`,
            label: `${res} + ${uo} + ${yn}`,
            predicate: (s) =>
              oneXtwoResult(s.hf, s.af) === res &&
              (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)) &&
              (yn === 'Goal' ? isGoalNoGoalYes(s.hf, s.af) : !isGoalNoGoalYes(s.hf, s.af)),
          });
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c15_partial_final_uo') {
    pick1x2.forEach((partial) => {
      pick1x2.forEach((finalRes) => {
        underOver.forEach((uo) => {
          defs.push({
            id: `${comboKey}-${partial}${finalRes}-${uo}`,
            label: `${partial}/${finalRes} + ${uo}`,
            predicate: (s) =>
              oneXtwoResult(s.h1, s.a1) === partial &&
              oneXtwoResult(s.hf, s.af) === finalRes &&
              (uo === 'Over' ? isOver(s.hf + s.af, comboLine) : !isOver(s.hf + s.af, comboLine)),
          });
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c16_uo_home_away') {
    underOver.forEach((homeUo) => {
      underOver.forEach((awayUo) => {
        defs.push({
          id: `${comboKey}-${homeUo}-${awayUo}`,
          label: `${homeUo} + ${awayUo}`,
          predicate: (s) =>
            (homeUo === 'Over' ? isOver(s.hf, comboTeamLine) : !isOver(s.hf, comboTeamLine)) &&
            (awayUo === 'Over' ? isOver(s.af, comboTeamLine) : !isOver(s.af, comboTeamLine)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c17_1x2_1t_dc_ft') {
    pick1x2.forEach((ht) => {
      pickDc.forEach((dc) => {
        defs.push({
          id: `${comboKey}-${ht}-${dc}`,
          label: `${ht} 1T + ${dc.toUpperCase()} FT`,
          predicate: (s) => oneXtwoResult(s.h1, s.a1) === ht && dcResult(dc, s.hf, s.af),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c18_dc_1t_1x2_ft') {
    pickDc.forEach((dc) => {
      pick1x2.forEach((ft) => {
        defs.push({
          id: `${comboKey}-${dc}-${ft}`,
          label: `${dc.toUpperCase()} 1T + ${ft} FT`,
          predicate: (s) => dcResult(dc, s.h1, s.a1) && oneXtwoResult(s.hf, s.af) === ft,
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c19_dc_1t_dc_ft') {
    pickDc.forEach((dc1t) => {
      pickDc.forEach((dcft) => {
        defs.push({
          id: `${comboKey}-${dc1t}-${dcft}`,
          label: `${dc1t.toUpperCase()} 1T + ${dcft.toUpperCase()} FT`,
          predicate: (s) => dcResult(dc1t, s.h1, s.a1) && dcResult(dcft, s.hf, s.af),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c20_1t_1x2_gng') {
    pick1x2.forEach((res) => {
      yesNo.forEach((yn) => {
        defs.push({
          id: `${comboKey}-${res}-${yn}`,
          label: `${res} + ${yn}`,
          predicate: (s) =>
            oneXtwoResult(s.h1, s.a1) === res &&
            (yn === 'Goal' ? isGoalNoGoalYes(s.h1, s.a1) : !isGoalNoGoalYes(s.h1, s.a1)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c21_1t_1x2_uo') {
    pick1x2.forEach((res) => {
      underOver.forEach((uo) => {
        defs.push({
          id: `${comboKey}-${res}-${uo}`,
          label: `${res} + ${uo}`,
          predicate: (s) =>
            oneXtwoResult(s.h1, s.a1) === res &&
            (uo === 'Over' ? isOver(s.h1 + s.a1, comboLine) : !isOver(s.h1 + s.a1, comboLine)),
        });
      });
    });
    return defs;
  }

  if (comboKey === 'c22_2t_1x2_uo') {
    pick1x2.forEach((res) => {
      underOver.forEach((uo) => {
        defs.push({
          id: `${comboKey}-${res}-${uo}`,
          label: `${res} + ${uo}`,
          predicate: (s) =>
            oneXtwoResult(s.h2, s.a2) === res &&
            (uo === 'Over' ? isOver(s.h2 + s.a2, comboLine) : !isOver(s.h2 + s.a2, comboLine)),
        });
      });
    });
    return defs;
  }

  throw new Error(`[comboEngine] Unknown comboKey: ${comboKey}`);
}

export function buildComboChanceOutcomeDefinitions(
  params: BuildComboChanceOutcomeDefinitionsParams,
): ComboOutcomeDefinition[] {
  const { comboChanceKey, comboLine } = params;
  const overFt = (s: ComboScoreState) => isOver(s.hf + s.af, comboLine);
  const underFt = (s: ComboScoreState) => !isOver(s.hf + s.af, comboLine);
  const goal = (s: ComboScoreState) => isGoalNoGoalYes(s.hf, s.af);
  const noGoal = (s: ComboScoreState) => !isGoalNoGoalYes(s.hf, s.af);
  const homeWin = (s: ComboScoreState) => s.hf > s.af;
  const awayWin = (s: ComboScoreState) => s.af > s.hf;
  const drawFt = (s: ComboScoreState) => s.hf === s.af;
  const homeWinHt = (s: ComboScoreState) => s.h1 > s.a1;
  const awayWinHt = (s: ComboScoreState) => s.a1 > s.h1;
  const drawHt = (s: ComboScoreState) => s.h1 === s.a1;

  if (comboChanceKey === 'cc_goal_or_over') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => goal(s) || overFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => noGoal(s) && underFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_goal_or_under') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => goal(s) || underFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => noGoal(s) && overFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_nogoal_or_over') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => noGoal(s) || overFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => goal(s) && underFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_nogoal_or_under') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => noGoal(s) || underFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => goal(s) && overFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_1_or_goal') {
    return [
      { id: `${comboChanceKey}-yes`, label: '1 O GOAL', predicate: (s) => homeWin(s) || goal(s) },
      {
        id: `${comboChanceKey}-no`,
        label: 'X2 + NOGOAL',
        predicate: (s) => !homeWin(s) && noGoal(s),
      },
    ];
  }
  if (comboChanceKey === 'cc_1_or_nogoal') {
    return [
      {
        id: `${comboChanceKey}-yes`,
        label: '1 O NOGOAL',
        predicate: (s) => homeWin(s) || noGoal(s),
      },
      { id: `${comboChanceKey}-no`, label: 'X2 + GOAL', predicate: (s) => !homeWin(s) && goal(s) },
    ];
  }
  if (comboChanceKey === 'cc_1_or_over') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => homeWin(s) || overFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !homeWin(s) && underFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_1_or_under') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => homeWin(s) || underFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !homeWin(s) && overFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_x_or_goal') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'X O GOAL', predicate: (s) => drawFt(s) || goal(s) },
      {
        id: `${comboChanceKey}-no`,
        label: '12 + NOGOAL',
        predicate: (s) => !drawFt(s) && noGoal(s),
      },
    ];
  }
  if (comboChanceKey === 'cc_x_or_nogoal') {
    return [
      {
        id: `${comboChanceKey}-yes`,
        label: 'X O NOGOAL',
        predicate: (s) => drawFt(s) || noGoal(s),
      },
      { id: `${comboChanceKey}-no`, label: '12 + GOAL', predicate: (s) => !drawFt(s) && goal(s) },
    ];
  }
  if (comboChanceKey === 'cc_x_or_over') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => drawFt(s) || overFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !drawFt(s) && underFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_x_or_under') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => drawFt(s) || underFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !drawFt(s) && overFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_2_or_goal') {
    return [
      { id: `${comboChanceKey}-yes`, label: '2 O GOAL', predicate: (s) => awayWin(s) || goal(s) },
      {
        id: `${comboChanceKey}-no`,
        label: '1X + NOGOAL',
        predicate: (s) => !awayWin(s) && noGoal(s),
      },
    ];
  }
  if (comboChanceKey === 'cc_2_or_nogoal') {
    return [
      {
        id: `${comboChanceKey}-yes`,
        label: '2 O NOGOAL',
        predicate: (s) => awayWin(s) || noGoal(s),
      },
      { id: `${comboChanceKey}-no`, label: '1X + GOAL', predicate: (s) => !awayWin(s) && goal(s) },
    ];
  }
  if (comboChanceKey === 'cc_2_or_over') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => awayWin(s) || overFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !awayWin(s) && underFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_2_or_under') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => awayWin(s) || underFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !awayWin(s) && overFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_1_1t_or_1_ft') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => homeWinHt(s) || homeWin(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !homeWinHt(s) && !homeWin(s) },
    ];
  }
  if (comboChanceKey === 'cc_x_1t_or_x_ft') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => drawHt(s) || drawFt(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !drawHt(s) && !drawFt(s) },
    ];
  }
  if (comboChanceKey === 'cc_2_1t_or_2_ft') {
    return [
      { id: `${comboChanceKey}-yes`, label: 'SI', predicate: (s) => awayWinHt(s) || awayWin(s) },
      { id: `${comboChanceKey}-no`, label: 'NO', predicate: (s) => !awayWinHt(s) && !awayWin(s) },
    ];
  }

  throw new Error(`[comboEngine] Unknown comboChanceKey: ${comboChanceKey}`);
}
