import { getLocale, t } from '@/core/i18n';
import { localizeMarketName } from '@/modules/leagues/quotes/constants/marketNames';

import { hw } from '../i18n/register';

import type { WinAiOutcome, WinAiValuebetRow } from './schemas';

type WinAiSelectionSource = Pick<WinAiValuebetRow, 'selectionKey' | 'total'>;
type WinAiMarketSource = Pick<WinAiValuebetRow, 'marketId' | 'marketKey' | 'marketLabel'>;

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

function normalizeSelectionKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_');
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
    return new Intl.DateTimeFormat(getLocale(), {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatWinAiShortDate(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      day: '2-digit',
      month: 'short',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatWinAiNumericDate(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      day: '2-digit',
      month: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(5, 10);
  }
}

export function formatWinAiTime(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

export function formatWinAiMonthLabel(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 7);
  }
}

export function formatWinAiDayLabel(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      weekday: 'long',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatWinAiWeekLabel(value: string | null | undefined): string {
  if (!value) return hw('bankroll.history.weekUnknown', 'Settimana');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return hw('bankroll.history.weekUnknown', 'Settimana');

  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return hw('bankroll.history.week', 'Settimana {{week}}', { week });
}

export function resolveWinAiFixtureLabel(
  row: Pick<WinAiValuebetRow, 'fixtureId' | 'fixtureLabel' | 'homeTeam' | 'awayTeam'>,
): string {
  if (row.fixtureLabel?.trim()) return row.fixtureLabel.trim();
  if (row.homeTeam?.trim() && row.awayTeam?.trim()) {
    return `${row.homeTeam.trim()} vs ${row.awayTeam.trim()}`;
  }
  return `Fixture #${row.fixtureId}`;
}

export function resolveWinAiMarketLabel(row: WinAiMarketSource): string {
  const fallbackLabel = row.marketLabel?.trim() || row.marketKey?.trim();
  if (row.marketId !== null && row.marketId !== undefined && fallbackLabel) {
    return localizeMarketName({ id: String(row.marketId), name: fallbackLabel }, getLocale());
  }
  if (fallbackLabel) return startCase(fallbackLabel);
  return t('common.market', 'Mercato');
}

export function resolveWinAiSelectionBaseLabel(selectionKey: string): string {
  const normalized = normalizeSelectionKey(selectionKey);

  if (normalized === 'home') return '1';
  if (normalized === 'draw' || normalized === 'tie') return 'X';
  if (normalized === 'away') return '2';
  if (normalized === 'over') return 'Over';
  if (normalized === 'under') return 'Under';
  if (normalized === 'yes') return hw('selection.yes', 'Yes');
  if (normalized === 'no') return hw('selection.no', 'No');

  return startCase(selectionKey);
}

export function resolveWinAiSelectionLabel(row: WinAiSelectionSource): string {
  const baseLabel = resolveWinAiSelectionBaseLabel(row.selectionKey);
  if (row.total === null || row.total === undefined) return baseLabel;
  return `${baseLabel} ${formatWinAiCompact(row.total, 1)}`;
}

export function resolveWinAiSelectionShortLabel(row: WinAiSelectionSource): string {
  return resolveWinAiSelectionLabel(row);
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
  if (outcome === 'win') return hw('status.win', 'Win');
  if (outcome === 'loss') return hw('status.loss', 'Loss');
  if (outcome === 'void') return hw('status.void', 'Void');
  return hw('status.pending', 'Pending');
}
