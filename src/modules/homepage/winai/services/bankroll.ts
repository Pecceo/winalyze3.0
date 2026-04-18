import { WINAI_BANKROLL_START } from '../constants';

import type {
  WinAiBankrollPoint,
  WinAiBankrollSummary,
  WinAiBettingStrategy,
  WinAiOutcome,
} from './schemas';

type BankrollComputationRow = {
  id: string;
  createdAt: string | null;
  modelProbability?: number | null;
  odd: number | null;
  outcome: WinAiOutcome;
  settledAt?: string | null;
};

type SettledBankrollRow<T extends BankrollComputationRow> = T & {
  outcome: 'win' | 'loss' | 'void';
};

function resolveEventTimestamp(
  row: Pick<BankrollComputationRow, 'createdAt' | 'settledAt'>,
): number {
  return Date.parse(row.settledAt ?? row.createdAt ?? '') || 0;
}

function toChronologicalRows<T extends BankrollComputationRow>(rows: T[]): T[] {
  return [...rows].sort((left, right) => {
    const leftTs = resolveEventTimestamp(left);
    const rightTs = resolveEventTimestamp(right);
    if (leftTs !== rightTs) return leftTs - rightTs;
    return left.id.localeCompare(right.id);
  });
}

function toSettledRows<T extends BankrollComputationRow>(rows: T[]): Array<SettledBankrollRow<T>> {
  return toChronologicalRows(rows).filter(
    (row): row is SettledBankrollRow<T> =>
      row.outcome === 'win' || row.outcome === 'loss' || row.outcome === 'void',
  );
}

export function createEmptyBankrollSummary(strategy: WinAiBettingStrategy): WinAiBankrollSummary {
  return {
    strategy,
    bankroll: WINAI_BANKROLL_START,
    profit: 0,
    turnover: 0,
    yield: 0,
    roi: 0,
    wins: 0,
    losses: 0,
    voids: 0,
    betsSettled: 0,
  };
}

export function resolveKellyFraction(
  probability: number | null | undefined,
  odd: number | null | undefined,
): number {
  if (
    probability === null ||
    probability === undefined ||
    odd === null ||
    odd === undefined ||
    odd <= 1
  ) {
    return 0;
  }

  const b = odd - 1;
  if (b <= 0) return 0;

  const fullKelly = (b * probability - (1 - probability)) / b;
  if (!Number.isFinite(fullKelly) || fullKelly <= 0) return 0;

  const prudente = fullKelly * 0.25;
  return Math.max(0.005, Math.min(0.02, prudente));
}

function createBankrollPoint<T extends BankrollComputationRow>(
  step: number,
  bankroll: number,
  row?: T,
): WinAiBankrollPoint {
  return {
    step,
    bankroll,
    createdAt: row?.settledAt ?? row?.createdAt ?? null,
  };
}

export function computeFlatBankrollSeries<T extends BankrollComputationRow>(
  rows: T[],
): WinAiBankrollPoint[] {
  const settled = toSettledRows(rows);
  let bankroll = WINAI_BANKROLL_START;

  const series: WinAiBankrollPoint[] = [createBankrollPoint(0, bankroll)];

  settled.forEach((row, index) => {
    if (row.outcome === 'win') {
      bankroll += row.odd !== null && row.odd !== undefined && row.odd > 1 ? row.odd - 1 : 0;
    } else if (row.outcome === 'loss') {
      bankroll -= 1;
    }

    series.push(createBankrollPoint(index + 1, bankroll, row));
  });

  return series;
}

export function computeKellyBankrollSeries<T extends BankrollComputationRow>(
  rows: T[],
): WinAiBankrollPoint[] {
  const settled = toSettledRows(rows);
  let bankroll = WINAI_BANKROLL_START;
  let step = 0;

  const series: WinAiBankrollPoint[] = [createBankrollPoint(0, bankroll)];

  for (const row of settled) {
    const fraction = resolveKellyFraction(row.modelProbability, row.odd);
    if (fraction <= 0) continue;

    const stake = bankroll * fraction;

    if (row.outcome === 'win') {
      bankroll +=
        row.odd !== null && row.odd !== undefined && row.odd > 1 ? stake * (row.odd - 1) : 0;
    } else if (row.outcome === 'loss') {
      bankroll -= stake;
    }

    step += 1;
    series.push(createBankrollPoint(step, bankroll, row));
  }

  return series;
}

export function computeFlatBankrollSummary<T extends BankrollComputationRow>(
  rows: T[],
): WinAiBankrollSummary {
  const settled = toSettledRows(rows);
  if (settled.length === 0) {
    return createEmptyBankrollSummary('macchiavelli');
  }

  let profit = 0;
  let wins = 0;
  let losses = 0;
  let voids = 0;

  for (const row of settled) {
    if (row.outcome === 'win') {
      wins += 1;
      profit += row.odd !== null && row.odd !== undefined && row.odd > 1 ? row.odd - 1 : 0;
      continue;
    }

    if (row.outcome === 'loss') {
      losses += 1;
      profit -= 1;
      continue;
    }

    voids += 1;
  }

  const turnover = settled.length;
  const bankroll = WINAI_BANKROLL_START + profit;

  return {
    strategy: 'macchiavelli',
    bankroll,
    profit,
    turnover,
    yield: turnover > 0 ? profit / turnover : 0,
    roi: (bankroll - WINAI_BANKROLL_START) / WINAI_BANKROLL_START,
    wins,
    losses,
    voids,
    betsSettled: settled.length,
  };
}

export function computeKellyBankrollSummary<T extends BankrollComputationRow>(
  rows: T[],
): WinAiBankrollSummary {
  const settled = toSettledRows(rows);
  if (settled.length === 0) {
    return createEmptyBankrollSummary('kelly_prudente');
  }

  let bankroll = WINAI_BANKROLL_START;
  let turnover = 0;
  let profit = 0;
  let wins = 0;
  let losses = 0;
  let voids = 0;
  let betsSettled = 0;

  for (const row of settled) {
    const fraction = resolveKellyFraction(row.modelProbability, row.odd);
    if (fraction <= 0) continue;

    const stake = bankroll * fraction;
    let rowProfit = 0;

    if (row.outcome === 'win') {
      wins += 1;
      rowProfit =
        row.odd !== null && row.odd !== undefined && row.odd > 1 ? stake * (row.odd - 1) : 0;
    } else if (row.outcome === 'loss') {
      losses += 1;
      rowProfit = -stake;
    } else {
      voids += 1;
    }

    turnover += stake;
    profit += rowProfit;
    bankroll += rowProfit;
    betsSettled += 1;
  }

  return {
    strategy: 'kelly_prudente',
    bankroll,
    profit,
    turnover,
    yield: turnover > 0 ? profit / turnover : 0,
    roi: (bankroll - WINAI_BANKROLL_START) / WINAI_BANKROLL_START,
    wins,
    losses,
    voids,
    betsSettled,
  };
}
