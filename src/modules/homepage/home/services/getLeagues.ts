// File: src/modules/homepage/home/services/getLeagues.ts
// Descrizione: Fetch leagues per Home.
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { filterVisibleLeagues } from '@/shared/utils/hiddenLeagues';
import { isHttpUrl } from '@/shared/utils/url';
import { logger } from '@/src/core/logger/logger';

import { normalizeCardHex } from '../lib/leagueCardPremiumPalette';
import {
  createHomepageEmptyResult,
  createHomepageErrorResult,
  createHomepageSuccessResult,
  type HomepageQueryResult,
  unwrapHomepageQueryResult,
} from '../queryContract';

import {
  HomeLeagueWithColorRowListSchema,
  LeagueListSchema,
  type HomeLeagueWithColorRow,
  type LeagueList,
} from './schemas';

const SCOPE = 'Homepage.Home';
const SUPABASE_EGRESS_QUOTA_CODE = 'exceed_egress_quota';

const toStr = (v: unknown): string | undefined =>
  v === null || v === undefined ? undefined : String(v);
const toInt = (v: unknown): number | undefined => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && /^\d+$/.test(v)) return Number(v);
  return undefined;
};
const normalizeHexColor = (value: unknown): string | undefined => {
  const raw = toStr(value);
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  return normalized;
};
// usa util condivisa isHttpUrl (rimosso helper locale)

function isSupabaseEgressQuotaExceeded(message: unknown): boolean {
  if (typeof message !== 'string') return false;
  const normalized = message.toLowerCase();
  return normalized.includes(SUPABASE_EGRESS_QUOTA_CODE);
}

function logSupabaseQueryIssue(params: { reason: 'query-failed'; message: string }) {
  const payload = { reason: params.reason, message: params.message };
  if (isSupabaseEgressQuotaExceeded(params.message)) {
    logger.warn(`${SCOPE}.GetLeagues.Warn`, {
      reason: 'service-restricted',
      queryReason: params.reason,
      code: SUPABASE_EGRESS_QUOTA_CODE,
      message: params.message,
    });
    return;
  }
  logger.error(`${SCOPE}.GetLeagues.Error`, payload);
}

export async function getLeaguesResult(opts?: {
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<HomepageQueryResult<LeagueList[number]>> {
  try {
    if (opts?.signal?.aborted) return createHomepageEmptyResult<LeagueList[number]>();
    const supabase = opts?.client ?? getSupabaseClient();
    if (!supabase) {
      logger.error(`${SCOPE}.GetLeagues.Error`, { reason: 'missing-supabase-client' });
      return createHomepageErrorResult<LeagueList[number]>(
        new Error('Supabase client unavailable'),
        'missing-supabase-client',
      );
    }

    const { data, error } = await supabase
      .from('home_leagues_with_colors')
      .select(
        [
          'id',
          'name',
          'logo',
          'current_season_name',
          'country_id',
          'country_name',
          'country_flag',
          'country_code',
          'country_continent',
          'background_color',
        ].join(','),
      );

    if (error) {
      logSupabaseQueryIssue({ reason: 'query-failed', message: error.message });
      return createHomepageErrorResult<LeagueList[number]>(error, 'query-failed');
    }

    if (opts?.signal?.aborted) return createHomepageEmptyResult<LeagueList[number]>();
    const parsedRows = HomeLeagueWithColorRowListSchema.safeParse(data ?? []);
    if (!parsedRows.success) {
      logger.error(`${SCOPE}.GetLeagues.Error`, {
        reason: 'validation-failed',
        issues: parsedRows.error.issues,
      });
      return createHomepageErrorResult<LeagueList[number]>(parsedRows.error, 'validation-failed');
    }

    const isHttpUrlUnknown = (v: unknown): v is string =>
      typeof v === 'string' ? isHttpUrl(v) : false;
    const rows: HomeLeagueWithColorRow[] = parsedRows.data;
    const normalized = rows.map((row, idx) => {
      const id = row.id !== null && row.id !== undefined ? String(row.id) : String(idx);
      const country = toStr(row.country_name);
      const countryId = toInt(row.country_id);
      const countryCode = toStr(row.country_code);
      const countryContinent = toStr(row.country_continent);
      const flagCandidates: unknown[] = [row.country_flag];
      const resolvedFlag = flagCandidates.find(isHttpUrlUnknown);
      const logoCandidates: unknown[] = [row.logo];
      const resolvedLogo = logoCandidates.find(isHttpUrlUnknown);
      return {
        id,
        name: toStr(row.name),
        logo: resolvedLogo ? String(resolvedLogo) : undefined,
        color: normalizeHexColor(row.background_color),
        ...(row.gradient_start_color !== undefined
          ? { gradient_start_color: normalizeCardHex(row.gradient_start_color) ?? null }
          : {}),
        ...(row.gradient_end_color !== undefined
          ? { gradient_end_color: normalizeCardHex(row.gradient_end_color) ?? null }
          : {}),
        ...(row.logo_backplate_color !== undefined
          ? { logo_backplate_color: normalizeCardHex(row.logo_backplate_color) ?? null }
          : {}),
        country,
        flag: resolvedFlag ? String(resolvedFlag) : undefined,
        current_season: toStr(row.current_season_name),
        ...(countryId !== undefined ? { country_id: countryId } : {}),
        ...(countryCode ? { country_code: countryCode } : {}),
        ...(countryContinent ? { country_continent: countryContinent } : {}),
      };
    });

    const visibleLeagues = filterVisibleLeagues(normalized);
    const parsed = LeagueListSchema.safeParse(visibleLeagues);
    if (!parsed.success) {
      logger.error(`${SCOPE}.GetLeagues.Error`, {
        reason: 'validation-failed',
        issues: parsed.error.issues,
      });
      return createHomepageErrorResult<LeagueList[number]>(parsed.error, 'validation-failed');
    }

    logger.info(`${SCOPE}.GetLeagues.Success`, { count: parsed.data.length });
    return createHomepageSuccessResult(parsed.data);
  } catch (err) {
    logger.error(`${SCOPE}.GetLeagues.Error`, {
      reason: 'exception',
      message: err instanceof Error ? err.message : String(err),
    });
    return createHomepageErrorResult<LeagueList[number]>(err, 'exception');
  }
}

export async function getLeagues(opts?: {
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<LeagueList> {
  const result = await getLeaguesResult(opts);
  return unwrapHomepageQueryResult(result);
}
