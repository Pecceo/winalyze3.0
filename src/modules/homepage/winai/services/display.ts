import { getLocale, t } from '@/core/i18n';
import { localizeMarketName } from '@/modules/leagues/quotes/constants/marketNames';

import { hw } from '../i18n/register';

import type { WinAiOutcome, WinAiValuebetRow } from './schemas';

type WinAiSelectionSource = Pick<WinAiValuebetRow, 'selectionKey' | 'total'>;
type WinAiMarketSource = Pick<WinAiValuebetRow, 'marketId' | 'marketKey' | 'marketLabel'>;

type WinAiDateFormatKind = 'dateTime' | 'shortDate' | 'numericDate' | 'time' | 'month' | 'day';

const DATE_FORMAT_OPTIONS: Record<WinAiDateFormatKind, Intl.DateTimeFormatOptions> = {
  dateTime: { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' },
  shortDate: { day: '2-digit', month: 'short' },
  numericDate: { day: '2-digit', month: '2-digit' },
  time: { hour: '2-digit', minute: '2-digit' },
  month: { month: 'long', year: 'numeric' },
  day: { weekday: 'long', day: '2-digit' },
};

const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getDateFormatter(kind: WinAiDateFormatKind): Intl.DateTimeFormat {
  const locale = getLocale();
  const cacheKey = `${locale}:${kind}`;
  const cached = dateFormatterCache.get(cacheKey);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat(locale, DATE_FORMAT_OPTIONS[kind]);
  dateFormatterCache.set(cacheKey, formatter);
  return formatter;
}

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
    return getDateFormatter('dateTime').format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatWinAiShortDate(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return getDateFormatter('shortDate').format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatWinAiNumericDate(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return getDateFormatter('numericDate').format(date);
  } catch {
    return date.toISOString().slice(5, 10);
  }
}

export function formatWinAiTime(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return getDateFormatter('time').format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

export function formatWinAiMonthLabel(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return getDateFormatter('month').format(date);
  } catch {
    return date.toISOString().slice(0, 7);
  }
}

export function formatWinAiDayLabel(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return getDateFormatter('day').format(date);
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

type WinAiPickLabel = { headline: string; context: string };
type WinAiPickSource = Pick<
  WinAiValuebetRow,
  'marketKey' | 'selectionKey' | 'total' | 'homeTeam' | 'awayTeam' | 'marketId' | 'marketLabel'
>;

/**
 * Esito "tecnico" da bookmaker (1/X/2, 1X, Under/Over, Goal/No Goal, Parziale/Finale…) + nome
 * mercato standard, per TUTTI i mercati/esiti presenti in `prediction_ai`. Codici universali
 * (1/X/2, Over/Under) hardcoded; nomi mercato e pochi atomi (Goal/No Goal, Sì/No, Pari/Dispari) via i18n.
 */
export function resolveWinAiPickLabel(row: WinAiPickSource): WinAiPickLabel {
  const mk = (row.marketKey ?? '').trim().toUpperCase();
  const sk = normalizeSelectionKey(row.selectionKey);
  const line =
    row.total !== null && row.total !== undefined ? formatWinAiCompact(row.total, 1) : null;

  const ctx = (key: string, fallback: string): string => hw(`pick.ctx.${key}`, fallback);
  const code = (side: string): string => (side === 'home' ? '1' : side === 'away' ? '2' : 'X');
  const ou = (dir: string): string => `${dir === 'under' ? 'Under' : 'Over'} ${line ?? ''}`.trim();

  switch (mk) {
    case 'FULLTIME_RESULT':
      return { headline: code(sk), context: ctx('fulltime_result', 'Esito finale') };
    case 'HALF_TIME_RESULT':
      return { headline: code(sk), context: ctx('half_time_result', 'Esito 1° tempo') };
    case 'DRAW_NO_BET':
      return { headline: sk === 'away' ? '2' : '1', context: ctx('draw_no_bet', 'Draw No Bet') };
    case 'DOUBLE_CHANCE':
    case 'DOUBLE_CHANCE_2H': {
      const dc: Record<string, string> = { home_draw: '1X', home_away: '12', draw_away: 'X2' };
      const context =
        mk === 'DOUBLE_CHANCE_2H'
          ? ctx('double_chance_2h', 'Doppia Chance 2° tempo')
          : ctx('double_chance', 'Doppia Chance');
      return { headline: dc[sk] ?? sk.toUpperCase(), context };
    }
    case 'HALF_TIME_FULL_TIME': {
      const [ht, ft] = sk.split('_');
      return {
        headline: `${code(ht ?? '')}/${code(ft ?? '')}`,
        context: ctx('half_time_full_time', 'Risultato Parziale/Finale'),
      };
    }
    case 'RESULT_TOTAL_GOALS': {
      const [res, dir] = sk.split('_');
      return {
        headline: `${code(res ?? '')} + ${ou(dir ?? 'over')}`,
        context: ctx('result_total_goals', 'Risultato + Under/Over'),
      };
    }
    case 'GOALS_OVER_UNDER':
      if (line) return { headline: ou(sk), context: ctx('goals_over_under', 'Under/Over') };
      break;
    case 'GOALS_OU_1H':
      if (line) return { headline: ou(sk), context: ctx('goals_ou_1h', 'Under/Over 1° tempo') };
      break;
    case 'BTTS':
    case 'BTTS_1H':
    case 'BTTS_2H': {
      const context =
        mk === 'BTTS_1H'
          ? ctx('btts_1h', 'Goal/No Goal 1° tempo')
          : mk === 'BTTS_2H'
            ? ctx('btts_2h', 'Goal/No Goal 2° tempo')
            : ctx('btts', 'Goal/No Goal');
      return { headline: sk === 'yes' ? hw('pick.gg', 'Goal') : hw('pick.ng', 'No Goal'), context };
    }
    case 'HOME_TEAM_TO_SCORE':
      return {
        headline: sk === 'yes' ? hw('pick.yes', 'Sì') : hw('pick.no', 'No'),
        context: ctx('home_team_to_score', 'Segna Casa'),
      };
    case 'AWAY_TEAM_TO_SCORE':
      return {
        headline: sk === 'yes' ? hw('pick.yes', 'Sì') : hw('pick.no', 'No'),
        context: ctx('away_team_to_score', 'Segna Trasferta'),
      };
    case 'TEAM_CLEAN_SHEET':
      return {
        headline: sk === 'away' ? '2' : '1',
        context: ctx('team_clean_sheet', 'Porta Inviolata'),
      };
    case 'WIN_TO_NIL':
      return {
        headline: sk === 'away' ? '2' : '1',
        context: ctx('win_to_nil', 'Vince senza subire'),
      };
    case 'ODD_EVEN_1H':
      return {
        headline: sk === 'even' ? hw('pick.even', 'Pari') : hw('pick.odd', 'Dispari'),
        context: ctx('odd_even_1h', 'Pari/Dispari 1° tempo'),
      };
    default:
      break;
  }

  // Fallback per mercati non ancora mappati.
  if (sk === 'home' || sk === 'away' || sk === 'draw' || sk === 'tie') {
    return { headline: code(sk === 'tie' ? 'draw' : sk), context: resolveWinAiMarketLabel(row) };
  }
  if ((sk === 'over' || sk === 'under') && line) {
    return { headline: ou(sk), context: resolveWinAiMarketLabel(row) };
  }
  return { headline: resolveWinAiSelectionLabel(row), context: resolveWinAiMarketLabel(row) };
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
