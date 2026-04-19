import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import {
  computeFlatBankrollSummary,
  computeFlatBankrollSeries,
  computeKellyBankrollSummary,
  computeKellyBankrollSeries,
  createEmptyBankrollSummary,
} from './bankroll';
import { sortCalibrationRuns } from './calibration';
import {
  WinAiBankrollBetRowSchema,
  WinAiBankrollBetsPageSchema,
  WinAiBankrollPointSchema,
  WinAiDashboardMetricsSchema,
  WinAiValuebetRowSchema,
  WinAiValuebetsPageSchema,
  type WinAiBankrollBetRow,
  type WinAiBankrollBetsPage,
  type WinAiDashboardMetrics,
  type WinAiOutcome,
  type WinAiValuebetRow,
  type WinAiValuebetsPage,
} from './schemas';

type FetchWinAiOptions = {
  client?: SupabaseClientType;
  signal?: AbortSignal;
};

type FetchWinAiValuebetsParams = {
  cursor?: string | null;
  limit?: number;
};

type FetchWinAiBankrollBetsParams = {
  cursor?: string | null;
  limit?: number;
};

type RpcError = { message?: string } | Error | null | undefined;
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

const SCOPE = 'Homepage.WinAI';

export class WinAiDataError extends Error {
  code: 'missing-client' | 'rpc-error' | 'validation-error';
  override cause?: unknown;

  constructor(code: WinAiDataError['code'], message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = 'WinAiDataError';
    this.code = code;
    this.cause = options?.cause;
  }
}

function createAbortError() {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    throw new WinAiDataError('missing-client', 'WinAI non è disponibile in questo momento.');
  }
  return resolved;
}

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }
  return request;
}

function normalizeRpcError(error: RpcError) {
  if (error instanceof Error) return error;
  return new Error(error?.message ?? 'WinAI RPC failed');
}

function toNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toStringValue(value: unknown, fallback = ''): string {
  const normalized = toNullableString(value);
  if (normalized !== null && normalized !== undefined) return normalized;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toIntValue(value: unknown, fallback = 0): number {
  const normalized = toNullableNumber(value);
  return normalized !== null && normalized !== undefined ? Math.trunc(normalized) : fallback;
}

function toNullableInt(value: unknown): number | null {
  const normalized = toNullableNumber(value);
  return normalized !== null && normalized !== undefined ? Math.trunc(normalized) : null;
}

function clampProbability(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function resolveSortTimestamp(...values: Array<string | null | undefined>): number {
  for (const value of values) {
    const parsed = Date.parse(value ?? '');
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export function normalizeWinAiOutcome(value: unknown): WinAiOutcome {
  if (typeof value === 'boolean') {
    return value ? 'win' : 'loss';
  }

  if (value === null || value === undefined) return 'pending';

  const raw = String(value).trim().toLowerCase();
  if (!raw || raw === 'null' || raw === 'pending' || raw === 'open' || raw === 'unsettled') {
    return 'pending';
  }
  if (['true', 'win', 'won', '1', 'yes'].includes(raw)) return 'win';
  if (['false', 'loss', 'lost', '0', 'no'].includes(raw)) return 'loss';
  if (['void', 'refund', 'push', 'pushed'].includes(raw)) return 'void';
  return 'pending';
}

export function deriveWinAiModelProbability(input: {
  edge?: unknown;
  expectedValue?: unknown;
  modelProbability?: unknown;
  odd?: unknown;
}): number | null {
  const provided = toNullableNumber(input.modelProbability);
  if (provided !== null && provided !== undefined) return clampProbability(provided);

  const odd = toNullableNumber(input.odd);
  if (odd === null || odd === undefined || odd <= 1) return null;

  const edge = toNullableNumber(input.edge);
  if (edge !== null && edge !== undefined) {
    return clampProbability(edge + 1 / odd);
  }

  const expectedValue = toNullableNumber(input.expectedValue);
  if (expectedValue !== null && expectedValue !== undefined) {
    return clampProbability((expectedValue + 1) / odd);
  }

  return null;
}

function sortValuebetRows(rows: WinAiValuebetRow[]): WinAiValuebetRow[] {
  return [...rows].sort((left, right) => {
    const leftTs = resolveSortTimestamp(left.createdAt, left.kickoffAt);
    const rightTs = resolveSortTimestamp(right.createdAt, right.kickoffAt);
    if (leftTs !== rightTs) return rightTs - leftTs;
    return right.id.localeCompare(left.id);
  });
}

function sortBankrollRows(rows: WinAiBankrollBetRow[]): WinAiBankrollBetRow[] {
  return [...rows].sort((left, right) => {
    const leftTs = resolveSortTimestamp(left.settledAt, left.createdAt);
    const rightTs = resolveSortTimestamp(right.settledAt, right.createdAt);
    if (leftTs !== rightTs) return rightTs - leftTs;
    return right.id.localeCompare(left.id);
  });
}

export function normalizeWinAiValuebetRow(raw: unknown): WinAiValuebetRow {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};

  const row: WinAiValuebetRow = {
    id: toStringValue(input.id, '0'),
    fixtureId: toIntValue(input.fixtureId ?? input.fixture_id, 0),
    leagueId: toNullableInt(input.leagueId ?? input.league_id),
    marketId: toNullableInt(input.marketId ?? input.market_id),
    oddId: toNullableInt(input.oddId ?? input.odd_id),
    marketKey: toNullableString(input.marketKey ?? input.market_key),
    selectionKey: toStringValue(input.selectionKey ?? input.selection_key, 'selection'),
    total: toNullableNumber(input.total),
    odd: toNullableNumber(input.odd),
    outcome: normalizeWinAiOutcome(input.outcome ?? input.isWinning ?? input.is_winning),
    createdAt: toNullableString(input.createdAt ?? input.created_at),
    kickoffAt: toNullableString(input.kickoffAt ?? input.kickoff_at),
    fixtureLabel: toNullableString(input.fixtureLabel ?? input.fixture_label),
    homeTeam: toNullableString(input.homeTeam ?? input.home_team),
    awayTeam: toNullableString(input.awayTeam ?? input.away_team),
    homeTeamLogo: toNullableString(input.homeTeamLogo ?? input.home_team_logo),
    awayTeamLogo: toNullableString(input.awayTeamLogo ?? input.away_team_logo),
    leagueName: toNullableString(input.leagueName ?? input.league_name),
    leagueLogo: toNullableString(input.leagueLogo ?? input.league_logo),
    leagueCountryFlag: toNullableString(
      input.leagueCountryFlag ?? input.league_country_flag ?? input.country_flag,
    ),
    marketLabel: toNullableString(input.marketLabel ?? input.market_label),
    calibrationRunId: toNullableInt(input.calibrationRunId ?? input.calibration_run_id),
    modelProbability: deriveWinAiModelProbability({
      odd: input.odd,
      modelProbability: input.modelProbability ?? input.model_probability,
      edge: input.edge,
      expectedValue: input.expectedValue ?? input.expected_value,
    }),
    expectedValue: toNullableNumber(input.expectedValue ?? input.expected_value),
    edge: toNullableNumber(input.edge),
    confidenceScore: toNullableNumber(input.confidenceScore ?? input.confidence_score),
  };

  return WinAiValuebetRowSchema.parse(row);
}

export function normalizeWinAiValuebetsPage(raw: unknown): WinAiValuebetsPage {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const items = Array.isArray(input.items)
    ? sortValuebetRows(input.items.map((item) => normalizeWinAiValuebetRow(item)))
    : [];

  return WinAiValuebetsPageSchema.parse({
    items,
    nextCursor: toNullableString(input.nextCursor ?? input.next_cursor),
    totalMatching: Math.max(0, toIntValue(input.totalMatching ?? input.total_matching)),
  });
}

export function normalizeWinAiBankrollBetRow(raw: unknown): WinAiBankrollBetRow {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const outcome = normalizeWinAiOutcome(input.outcome ?? input.isWinning ?? input.is_winning);

  return WinAiBankrollBetRowSchema.parse({
    id: toStringValue(input.id, '0'),
    fixtureId: toIntValue(input.fixtureId ?? input.fixture_id, 0),
    marketId: toNullableInt(input.marketId ?? input.market_id),
    marketKey: toNullableString(input.marketKey ?? input.market_key),
    marketLabel: toNullableString(input.marketLabel ?? input.market_label),
    selectionKey: toStringValue(input.selectionKey ?? input.selection_key, 'selection'),
    total: toNullableNumber(input.total),
    odd: toNullableNumber(input.odd),
    outcome: outcome === 'pending' ? 'void' : outcome,
    createdAt: toNullableString(input.createdAt ?? input.created_at),
    settledAt: toNullableString(input.settledAt ?? input.settled_at),
    fixtureLabel: toNullableString(input.fixtureLabel ?? input.fixture_label),
    homeTeam: toNullableString(input.homeTeam ?? input.home_team),
    awayTeam: toNullableString(input.awayTeam ?? input.away_team),
    modelProbability: deriveWinAiModelProbability({
      odd: input.odd,
      modelProbability: input.modelProbability ?? input.model_probability,
      edge: input.edge,
      expectedValue: input.expectedValue ?? input.expected_value,
    }),
    expectedValue: toNullableNumber(input.expectedValue ?? input.expected_value),
    edge: toNullableNumber(input.edge),
    confidenceScore: toNullableNumber(input.confidenceScore ?? input.confidence_score),
  });
}

export function normalizeWinAiBankrollBetsPage(raw: unknown): WinAiBankrollBetsPage {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const items = Array.isArray(input.items)
    ? sortBankrollRows(input.items.map((item) => normalizeWinAiBankrollBetRow(item)))
    : [];

  return WinAiBankrollBetsPageSchema.parse({
    items,
    nextCursor: toNullableString(input.nextCursor ?? input.next_cursor),
    totalMatching: Math.max(0, toIntValue(input.totalMatching ?? input.total_matching)),
  });
}

function normalizeBankrollSummary(strategy: 'macchiavelli' | 'kelly_prudente', raw: unknown) {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const fallback = createEmptyBankrollSummary(strategy);

  return {
    strategy,
    bankroll: toNullableNumber(input.bankroll) ?? fallback.bankroll,
    profit: toNullableNumber(input.profit) ?? fallback.profit,
    turnover: toNullableNumber(input.turnover) ?? fallback.turnover,
    yield: toNullableNumber(input.yield) ?? fallback.yield,
    roi: toNullableNumber(input.roi) ?? fallback.roi,
    wins: Math.max(0, toIntValue(input.wins)),
    losses: Math.max(0, toIntValue(input.losses)),
    voids: Math.max(0, toIntValue(input.voids)),
    betsSettled: Math.max(0, toIntValue(input.betsSettled ?? input.bets_settled)),
  };
}

function normalizeCalibrationRun(raw: unknown) {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const wins = Math.max(0, toIntValue(input.wins));
  const losses = Math.max(0, toIntValue(input.losses));
  const voids = Math.max(0, toIntValue(input.voids));
  const decisive = wins + losses;

  return {
    runId: Math.max(0, toIntValue(input.runId ?? input.run_id)),
    activatedAt: toNullableString(input.activatedAt ?? input.activated_at),
    label: toStringValue(input.label, `Run ${toIntValue(input.runId ?? input.run_id)}`),
    wins,
    losses,
    voids,
    settledCount: Math.max(
      0,
      toIntValue(input.settledCount ?? input.settled_count, wins + losses + voids),
    ),
    winrate: toNullableNumber(input.winrate) ?? (decisive > 0 ? wins / decisive : 0),
  };
}

function normalizeBankrollPoint(raw: unknown) {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};

  return WinAiBankrollPointSchema.parse({
    step: Math.max(0, toIntValue(input.step)),
    bankroll: toNullableNumber(input.bankroll) ?? 0,
    createdAt: toNullableString(input.createdAt ?? input.created_at),
  });
}

export function normalizeWinAiDashboardMetrics(raw: unknown): WinAiDashboardMetrics {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const calibrationRunsInput = input.calibrationRuns ?? input.calibration_runs;
  const flatSeriesInput = input.flatSeries ?? input.flat_series;
  const kellySeriesInput =
    input.kellySeries ?? input.kelly_series ?? input.stakeSeries ?? input.stake_series;

  const normalized = {
    flatSummary: normalizeBankrollSummary('macchiavelli', input.flatSummary ?? input.flat_summary),
    kellySummary: normalizeBankrollSummary(
      'kelly_prudente',
      input.kellySummary ?? input.kelly_summary,
    ),
    flatSeries: Array.isArray(flatSeriesInput)
      ? flatSeriesInput.map((item: unknown) => normalizeBankrollPoint(item))
      : [],
    kellySeries: Array.isArray(kellySeriesInput)
      ? kellySeriesInput.map((item: unknown) => normalizeBankrollPoint(item))
      : [],
    calibrationRuns: sortCalibrationRuns(
      Array.isArray(calibrationRunsInput)
        ? calibrationRunsInput.map((item: unknown) => normalizeCalibrationRun(item))
        : [],
    ),
  };

  return WinAiDashboardMetricsSchema.parse(normalized);
}

export function buildWinAiDashboardFallback(rows: WinAiBankrollBetRow[]): WinAiDashboardMetrics {
  return WinAiDashboardMetricsSchema.parse({
    flatSummary: computeFlatBankrollSummary(rows),
    kellySummary: computeKellyBankrollSummary(rows),
    flatSeries: computeFlatBankrollSeries(rows),
    kellySeries: computeKellyBankrollSeries(rows),
    calibrationRuns: [],
  });
}

export async function fetchWinAiValuebetsPage(
  params: FetchWinAiValuebetsParams = {},
  options: FetchWinAiOptions = {},
): Promise<WinAiValuebetsPage> {
  if (options.signal?.aborted) {
    throw createAbortError();
  }

  const supabase = getClientOrThrow(options.client);

  try {
    let request = supabase.rpc('get_winai_valuebets_page', {
      cursor: params.cursor ?? undefined,
      limit_count: params.limit ?? 100,
    }) as RpcRequest<{ data: unknown; error: RpcError }>;

    request = attachAbortSignal(request, options.signal);
    const { data, error } = await request;

    if (options.signal?.aborted) throw createAbortError();
    if (error) {
      throw new WinAiDataError('rpc-error', 'Non siamo riusciti a recuperare le valuebet.', {
        cause: normalizeRpcError(error),
      });
    }

    return normalizeWinAiValuebetsPage(data);
  } catch (error) {
    if ((error as Error | undefined)?.name === 'AbortError') throw error;
    if (error instanceof WinAiDataError) throw error;
    logger.error(`${SCOPE}.Valuebets.Fetch.Error`, error);
    throw new WinAiDataError('rpc-error', 'Non siamo riusciti a recuperare le valuebet.', {
      cause: error,
    });
  }
}

export async function fetchWinAiBankrollBetsPage(
  params: FetchWinAiBankrollBetsParams = {},
  options: FetchWinAiOptions = {},
): Promise<WinAiBankrollBetsPage> {
  if (options.signal?.aborted) {
    throw createAbortError();
  }

  const supabase = getClientOrThrow(options.client);

  try {
    let request = supabase.rpc('get_winai_bankroll_bets_page', {
      cursor: params.cursor ?? undefined,
      limit_count: params.limit ?? 100,
    }) as RpcRequest<{ data: unknown; error: RpcError }>;

    request = attachAbortSignal(request, options.signal);
    const { data, error } = await request;

    if (options.signal?.aborted) throw createAbortError();
    if (error) {
      throw new WinAiDataError(
        'rpc-error',
        'Non siamo riusciti a recuperare lo storico bankroll.',
        {
          cause: normalizeRpcError(error),
        },
      );
    }

    return normalizeWinAiBankrollBetsPage(data);
  } catch (error) {
    if ((error as Error | undefined)?.name === 'AbortError') throw error;
    if (error instanceof WinAiDataError) throw error;
    logger.error(`${SCOPE}.BankrollBets.Fetch.Error`, error);
    throw new WinAiDataError('rpc-error', 'Non siamo riusciti a recuperare lo storico bankroll.', {
      cause: error,
    });
  }
}

export async function fetchWinAiDashboardMetrics(
  options: FetchWinAiOptions = {},
): Promise<WinAiDashboardMetrics> {
  if (options.signal?.aborted) {
    throw createAbortError();
  }

  const supabase = getClientOrThrow(options.client);

  try {
    let request = supabase.rpc('get_winai_dashboard_metrics') as RpcRequest<{
      data: unknown;
      error: RpcError;
    }>;

    request = attachAbortSignal(request, options.signal);
    const { data, error } = await request;

    if (options.signal?.aborted) throw createAbortError();
    if (error) {
      throw new WinAiDataError('rpc-error', 'Non siamo riusciti a costruire la dashboard WinAI.', {
        cause: normalizeRpcError(error),
      });
    }

    return normalizeWinAiDashboardMetrics(data);
  } catch (error) {
    if ((error as Error | undefined)?.name === 'AbortError') throw error;
    if (error instanceof WinAiDataError) throw error;
    logger.error(`${SCOPE}.Dashboard.Fetch.Error`, error);
    throw new WinAiDataError('rpc-error', 'Non siamo riusciti a costruire la dashboard WinAI.', {
      cause: error,
    });
  }
}
