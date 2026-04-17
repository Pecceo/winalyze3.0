import { WINAI_BANKROLL_START } from '../constants';

import type { WinAiBankrollSummary, WinAiBettingStrategy, WinAiValuebetRow } from './schemas';

type SettledValuebet = WinAiValuebetRow & { outcome: 'win' | 'loss' | 'void' };

function toChronologicalRows(rows: WinAiValuebetRow[]): WinAiValuebetRow[] {
  return [...rows].sort((left, right) => {
    const leftTs = Date.parse(left.createdAt ?? left.kickoffAt ?? '') || 0;
    const rightTs = Date.parse(right.createdAt ?? right.kickoffAt ?? '') || 0;
    if (leftTs !== rightTs) return leftTs - rightTs;
    return left.id.localeCompare(right.id);
  });
}

function toSettledRows(rows: WinAiValuebetRow[]): SettledValuebet[] {
  return toChronologicalRows(rows).filter(
    (row): row is SettledValuebet =>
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

export function computeFlatBankrollSummary(rows: WinAiValuebetRow[]): WinAiBankrollSummary {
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

export function computeKellyBankrollSummary(rows: WinAiValuebetRow[]): WinAiBankrollSummary {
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
