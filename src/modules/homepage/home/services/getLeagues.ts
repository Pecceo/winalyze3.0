// File: src/modules/homepage/home/services/getLeagues.ts
// Descrizione: Fetch leagues per Home.
/* eslint-disable import/order */

import { logger } from '@/src/core/logger/logger';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
// eslint-disable-next-line no-restricted-imports -- BUNDLE-08 keeps the homepage error contract local to homepage modules.
import {
  createHomepageEmptyResult,
  createHomepageErrorResult,
  createHomepageSuccessResult,
  type HomepageQueryResult,
  unwrapHomepageQueryResult,
} from '@/modules/homepage/shared';
import { filterVisibleLeagues } from '@/src/shared/utils/hiddenLeagues';
import { LeagueListSchema, type LeagueList } from './schemas';
import { isHttpUrl } from '@/src/shared/utils/url';

const SCOPE = 'Homepage.Home';
const SUPABASE_EGRESS_QUOTA_CODE = 'exceed_egress_quota';

type RawLeague = {
  id?: string | number;
  name?: string | number | null;
  logo?: string | number | null;
  country?: number | string | null;
  country_id?: number | string | null;
  country_code?: string | number | null;
  country_continent?: string | number | null;
  current_season?: string | number | null;
  current_season_name?: string | number | null;
  countries?: {
    id?: string | number | null;
    name?: string | number | null;
    code?: string | number | null;
    continent?: string | number | null;
    flag_image?: string | number | null;
  } | null;
  country_name?: string | number | null;
  country_flag?: string | number | null;
  flag_url?: string | number | null;
  flag_path?: string | number | null;
  flag?: string | number | null;
  logo_path?: string | number | null;
  image_path?: string | number | null;
};

type RawLeagueColor = {
  id?: string | number | null;
  background_color?: string | number | null;
};

const toStr = (v: unknown): string | undefined =>
  v === null || v === undefined ? undefined : String(v);
const isNumericLike = (v: unknown): boolean =>
  typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v));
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

function logSupabaseQueryIssue(params: {
  reason: 'query-failed' | 'league-colors-query-failed';
  message: string;
}) {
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

async function fetchLeagueColors(supabase: SupabaseClientType): Promise<Map<string, string>> {
  const colorMap = new Map<string, string>();
  const { data, error } = await supabase.from('league_colors').select('id,background_color');

  if (error) {
    logSupabaseQueryIssue({
      reason: 'league-colors-query-failed',
      message: error.message,
    });
    return colorMap;
  }

  const rows = Array.isArray(data) ? (data as RawLeagueColor[]) : [];
  rows.forEach((row) => {
    const id = toStr(row.id);
    const color = normalizeHexColor(row.background_color);
    if (id && color) {
      colorMap.set(id, color);
    }
  });

  return colorMap;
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
      .from('leagues')
      .select(
        [
          'id',
          'name',
          'logo',
          'current_season_name',
          'country',
          'countries!fk_leagues_country(id,name,flag_image,code,continent)',
        ].join(','),
      );

    if (error) {
      logSupabaseQueryIssue({ reason: 'query-failed', message: error.message });
      return createHomepageErrorResult<LeagueList[number]>(error, 'query-failed');
    }

    if (opts?.signal?.aborted) return createHomepageEmptyResult<LeagueList[number]>();
    const rows = Array.isArray(data) ? (data as RawLeague[]) : [];
    const colorMap = await fetchLeagueColors(supabase);

    const isHttpUrlUnknown = (v: unknown): v is string =>
      typeof v === 'string' ? isHttpUrl(v) : false;
    const normalized = rows.map((row, idx) => {
      const id = row.id !== null && row.id !== undefined ? String(row.id) : String(idx);
      const countryNameRaw = row.countries?.name ?? row.country_name ?? row.country;
      const country = isNumericLike(countryNameRaw) ? undefined : toStr(countryNameRaw);
      const countryId = toInt(row.countries?.id ?? row.country_id ?? row.country);
      const countryCode = toStr(row.countries?.code ?? row.country_code);
      const countryContinent = toStr(row.countries?.continent ?? row.country_continent);
      const flagCandidates: unknown[] = [
        row.countries?.flag_image,
        row.flag,
        row.country_flag,
        row.flag_url,
        row.flag_path,
      ];
      const resolvedFlag = flagCandidates.find(isHttpUrlUnknown);
      const logoCandidates: unknown[] = [row.logo, row.logo_path, row.image_path];
      const resolvedLogo = logoCandidates.find(isHttpUrlUnknown);
      return {
        id,
        name: toStr(row.name),
        logo: resolvedLogo ? String(resolvedLogo) : undefined,
        color: colorMap.get(id),
        country,
        flag: resolvedFlag ? String(resolvedFlag) : undefined,
        current_season: toStr(row.current_season ?? row.current_season_name),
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
