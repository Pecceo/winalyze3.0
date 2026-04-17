import { t } from '@/core/i18n';

import type { WinAiOutcome, WinAiValuebetRow } from './schemas';

function formatNumber(value: number, options?: Intl.NumberFormatOptions, fallback = '-'): string {
  if (!Number.isFinite(value)) return fallback;
  try {
    return new Intl.NumberFormat(undefined, options).format(value);
  } catch {
    return value.toFixed(options?.maximumFractionDigits ?? 2);
  }
}

function startCase(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(' ');
}

export function formatWinAiOdds(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatWinAiPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return formatNumber(value, {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}

export function formatWinAiCompact(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined) return '-';
  return formatNumber(value, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function formatWinAiDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat(undefined, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function resolveWinAiFixtureLabel(row: WinAiValuebetRow): string {
  if (row.fixtureLabel?.trim()) return row.fixtureLabel.trim();
  if (row.homeTeam?.trim() && row.awayTeam?.trim()) {
    return `${row.homeTeam.trim()} vs ${row.awayTeam.trim()}`;
  }
  return `Fixture #${row.fixtureId}`;
}

export function resolveWinAiMarketLabel(row: Pick<WinAiValuebetRow, 'marketLabel' | 'marketKey'>) {
  if (row.marketLabel?.trim()) return row.marketLabel.trim();
  if (row.marketKey?.trim()) return startCase(row.marketKey);
  return t('common.market', 'Mercato');
}

export function resolveWinAiSelectionLabel(
  row: Pick<WinAiValuebetRow, 'selectionKey' | 'total'>,
): string {
  const key = row.selectionKey.trim().toLowerCase();
  if ((key === 'over' || key === 'under') && row.total !== null && row.total !== undefined) {
    return `${key === 'over' ? 'Over' : 'Under'} ${formatWinAiCompact(row.total, 1)}`;
  }

  if (row.total !== null && row.total !== undefined && /over|under/.test(key)) {
    return `${startCase(key)} ${formatWinAiCompact(row.total, 1)}`;
  }

  return startCase(row.selectionKey);
}

export function resolveWinAiOutcomeTone(
  outcome: WinAiOutcome,
): 'success' | 'danger' | 'warning' | 'muted' {
  if (outcome === 'win') return 'success';
  if (outcome === 'loss') return 'danger';
  if (outcome === 'void') return 'warning';
  return 'muted';
}

export function resolveWinAiOutcomeLabel(outcome: WinAiOutcome): string {
  if (outcome === 'win') return 'WIN';
  if (outcome === 'loss') return 'LOSS';
  if (outcome === 'void') return 'VOID';
  return 'PENDING';
}
