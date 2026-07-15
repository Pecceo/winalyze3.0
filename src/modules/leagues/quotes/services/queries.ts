// File: src/modules/leagues/quotes/services/queries.ts
// Descrizione: Query Supabase per match/mercati/quote del modulo Quotes.
// Responsabilità: Eseguire SELECT, validare payload e restituire dati puliti per UI.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { isMarketAllowedForCategory, type Category } from '../constants/domain';
import { FETCH_SCOPE, SCOPE, SCOPE_KEY } from '../constants/scope';
import { buildAnalyticsRefs } from '../utils/analyticsPrivacy';

import {
  FixtureSchema,
  FixturesListSchema,
  LeagueOpenFixtureWithOddsRpcRowsSchema,
  MarketSchema,
  MarketsListSchema,
  OddsRowSchema,
  type Fixture,
  type LeagueOpenFixtureWithOddsRpcRow,
  type Market,
  type OddsRow,
} from './schemas';

const LOG_SCOPE = SCOPE_KEY;
const fetchEvent = (suffix: string) => `${FETCH_SCOPE}.${suffix}`;
const INVALID_INPUT_EVENT = `${SCOPE}.Input.InvalidId` as const;

type NumericIdKind = 'leagueId' | 'fixtureId' | 'marketId' | 'seasonId';

function ensureNumericId(raw: string | number, kind: NumericIdKind) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    const error = new Error(`Invalid ${kind}: expected numeric`);
    track(INVALID_INPUT_EVENT, { scope: LOG_SCOPE, kind, raw });
    throw error;
  }
  return parsed;
}

function optionalNumericId(raw: string | number | null | undefined, kind: NumericIdKind) {
  if (raw === null || raw === undefined || raw === '') return null;
  return ensureNumericId(raw, kind);
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${LOG_SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      reason: 'no-client',
    });
    throw new Error(message);
  }
  return resolved;
}

function toDateMs(value: string): number {
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : Number.POSITIVE_INFINITY;
}

function parseProbability(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const normalized = String(raw).replace('%', '').replace(',', '.').trim();
  if (!normalized) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  const scaled = parsed <= 1 ? parsed * 100 : parsed;
  if (!Number.isFinite(scaled)) return null;
  if (scaled < 0) return 0;
  if (scaled > 100) return 100;
  return scaled;
}

function mapRpcFixtureToFixture(row: LeagueOpenFixtureWithOddsRpcRow) {
  return {
    id: row.id,
    league_id: row.league_id,
    season_id: row.season_id ?? null,
    date: row.date,
    round: row.round ?? null,
    status: row.status ?? null,
    home_team:
      (row.home_team_id === null || row.home_team_id === undefined) &&
      (row.home_team_name === null || row.home_team_name === undefined) &&
      (row.home_team_logo === null || row.home_team_logo === undefined)
        ? null
        : {
            id: row.home_team_id,
            name: row.home_team_name,
            logo: row.home_team_logo ?? null,
          },
    away_team:
      (row.away_team_id === null || row.away_team_id === undefined) &&
      (row.away_team_name === null || row.away_team_name === undefined) &&
      (row.away_team_logo === null || row.away_team_logo === undefined)
        ? null
        : {
            id: row.away_team_id,
            name: row.away_team_name,
            logo: row.away_team_logo ?? null,
          },
  };
}

type UpcomingMatchesOptions = {
  client?: SupabaseClientType;
  seasonId?: string | number | null | undefined;
};

function resolveUpcomingMatchesOptions(
  input?: SupabaseClientType | UpcomingMatchesOptions,
): UpcomingMatchesOptions {
  if (!input) return {};
  if ('client' in input || 'seasonId' in input) return input as UpcomingMatchesOptions;
  return { client: input as SupabaseClientType };
}

export async function getUpcomingMatchesForNextRound(
  leagueId: string,
  optionsOrClient?: SupabaseClientType | UpcomingMatchesOptions,
): Promise<Fixture[]> {
  const options = resolveUpcomingMatchesOptions(optionsOrClient);
  const supabase = getClientOrThrow(options.client);
  const refs = buildAnalyticsRefs({ leagueId });
  const leagueIdNum = ensureNumericId(leagueId, 'leagueId');
  const seasonIdNum = optionalNumericId(options.seasonId, 'seasonId');

  const rpcParams: {
    p_league_id: number;
    p_limit_count?: number;
    p_season_id?: number;
  } = { p_league_id: leagueIdNum };
  if (seasonIdNum !== null) rpcParams.p_season_id = seasonIdNum;

  const { data, error } = await supabase.rpc('get_league_open_fixtures_with_odds', rpcParams);

  if (error) {
    logger.error(`${LOG_SCOPE}: open fixtures with odds rpc error`, error);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      step: 'rpc',
      ...refs,
    });
    throw error;
  }

  const safeRows = LeagueOpenFixtureWithOddsRpcRowsSchema.safeParse(
    Array.isArray(data) ? data : [],
  );
  if (!safeRows.success) {
    logger.error(`${LOG_SCOPE}: invalid open fixtures with odds payload`, safeRows.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'validation-failed',
      step: 'rpc-parse',
      ...refs,
    });
    throw new Error('Invalid fixtures data for upcoming matches');
  }

  const parsedFixtures = FixturesListSchema.safeParse(
    safeRows.data.map((row) => mapRpcFixtureToFixture(row)),
  );
  if (!parsedFixtures.success) {
    logger.error(`${LOG_SCOPE}: invalid mapped fixtures payload`, parsedFixtures.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'validation-failed',
      step: 'fixture-parse',
      ...refs,
    });
    throw new Error('Invalid fixtures data for upcoming matches');
  }

  const sortedFixtures = parsedFixtures.data.sort((a, b) => toDateMs(a.date) - toDateMs(b.date));
  if (sortedFixtures.length === 0) {
    track(fetchEvent('Empty'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'no-open-fixtures-with-odds',
      ...refs,
    });
    return [];
  }
  track(fetchEvent(sortedFixtures.length > 0 ? 'Success' : 'Empty'), {
    scope: LOG_SCOPE,
    kind: 'matches',
    count: sortedFixtures.length,
    ...refs,
  });

  return sortedFixtures;
}

export async function getMarketsForFixtureByCategory(
  fixtureId: string,
  category: Category,
  client?: SupabaseClientType,
): Promise<Market[]> {
  const supabase = getClientOrThrow(client);
  const fixtureIdNum = ensureNumericId(fixtureId, 'fixtureId');

  const { data, error } = await supabase
    .from('premium_odds')
    .select(
      `
      market_id,
      stopped,
      market:markets(id, name, developer_name)
    `,
    )
    .eq('fixture_id', fixtureIdNum)
    .eq('stopped', false);

  if (error) {
    logger.error(`${LOG_SCOPE}: markets fetch error`, error);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'markets',
      fixtureId,
      category,
    });
    throw error;
  }

  const deduped = new Map<string, Market>();
  for (const row of data ?? []) {
    const marketPayload = (row as { market?: unknown }).market;
    const parsed = MarketSchema.safeParse(marketPayload);
    if (!parsed.success) continue;
    const market = parsed.data;
    if (!isMarketAllowedForCategory(category, Number(market.id))) continue;
    deduped.set(market.id, market);
  }

  const parseResult = MarketsListSchema.safeParse(
    Array.from(deduped.values()).sort((a, b) => a.name.localeCompare(b.name, 'it')),
  );

  if (!parseResult.success) {
    logger.error(`${LOG_SCOPE}: invalid markets payload`, parseResult.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'markets',
      reason: 'validation-failed',
      fixtureId,
      category,
    });
    throw new Error('Invalid markets data for selected fixture/category');
  }

  const markets = parseResult.data;

  track(fetchEvent(markets.length > 0 ? 'Success' : 'Empty'), {
    scope: LOG_SCOPE,
    kind: 'markets',
    fixtureId,
    category,
    count: markets.length,
    reason: markets.length > 0 ? undefined : 'no-markets',
  });

  return markets;
}

export async function getOddsForFixtureMarket(
  fixtureId: string,
  marketId: string,
  client?: SupabaseClientType,
): Promise<OddsRow[]> {
  const supabase = getClientOrThrow(client);
  const fixtureIdNum = ensureNumericId(fixtureId, 'fixtureId');
  const marketIdNum = ensureNumericId(marketId, 'marketId');

  const { data, error } = await supabase
    .from('premium_odds')
    .select(
      `
      id,
      fixture_id,
      market_id,
      bookmaker_id,
      value,
      dp3,
      total,
      handicap,
      label,
      name,
      sort_order,
      probability,
      stopped,
      bookmaker:bookmakers(id, name)
    `,
    )
    .eq('fixture_id', fixtureIdNum)
    .eq('market_id', marketIdNum)
    .eq('stopped', false);

  if (error) {
    logger.error(`${LOG_SCOPE}: odds fetch error`, error);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'odds',
      fixtureId,
      marketId,
    });
    throw error;
  }

  const mapped: OddsRow[] = [];
  for (const row of data ?? []) {
    const raw = row as {
      id?: unknown;
      fixture_id?: unknown;
      market_id?: unknown;
      bookmaker_id?: unknown;
      value?: unknown;
      dp3?: unknown;
      total?: unknown;
      handicap?: unknown;
      label?: unknown;
      name?: unknown;
      sort_order?: unknown;
      probability?: unknown;
      bookmaker?: { id?: unknown; name?: unknown } | null;
    };

    const oddRaw = raw.value ?? raw.dp3;
    if (oddRaw === null || oddRaw === undefined || oddRaw === '') continue;
    const oddValue = Number(oddRaw);
    if (!Number.isFinite(oddValue)) continue;

    const lineCandidate = raw.total ?? raw.handicap;
    const lineNum = Number(lineCandidate);
    const sortOrderNum = Number(raw.sort_order);
    // sort_order grezzo: l'allineamento tra bookmaker con offset diversi (es. bet365 parte
    // da 0) è gestito a valle raggruppando gli outcome per label, non per sort_order.
    const normalizedSortOrder = Number.isFinite(sortOrderNum) ? sortOrderNum : null;

    const payload = {
      id: raw.id,
      fixture_id: raw.fixture_id,
      market_id: raw.market_id,
      bookmaker_id: raw.bookmaker_id,
      bookmaker_name: String(raw.bookmaker?.name ?? '').trim(),
      sort_order: normalizedSortOrder,
      label: typeof raw.label === 'string' ? raw.label : null,
      name: typeof raw.name === 'string' ? raw.name : null,
      line: Number.isFinite(lineNum) ? lineNum : null,
      probability: parseProbability(raw.probability),
      value: oddValue,
    };

    const parsed = OddsRowSchema.safeParse(payload);
    if (parsed.success) mapped.push(parsed.data);
  }

  const uniqueRows: OddsRow[] = [];
  const dedupeKeys = new Set<string>();
  for (const row of mapped) {
    const dedupeKey = `${row.sort_order ?? 'null'}|${row.bookmaker_id}|${row.value}`;
    if (dedupeKeys.has(dedupeKey)) continue;
    dedupeKeys.add(dedupeKey);
    uniqueRows.push(row);
  }

  const sorted = uniqueRows.sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    const byBook = a.bookmaker_name.localeCompare(b.bookmaker_name, 'it', { sensitivity: 'base' });
    if (byBook !== 0) return byBook;
    const aOutcome = `${a.label ?? ''}${a.name ?? ''}`.trim();
    const bOutcome = `${b.label ?? ''}${b.name ?? ''}`.trim();
    return aOutcome.localeCompare(bOutcome, 'it', { sensitivity: 'base' });
  });

  track(fetchEvent(sorted.length > 0 ? 'Success' : 'Empty'), {
    scope: LOG_SCOPE,
    kind: 'odds',
    fixtureId,
    marketId,
    count: sorted.length,
    reason: sorted.length > 0 ? undefined : 'no-odds',
  });

  return sorted;
}

// Legacy helper mantenuto per evitare rotture di import lato tests/components legacy.
export async function getFixtureByIdForDebug(
  fixtureId: string,
  client?: SupabaseClientType,
): Promise<Fixture | null> {
  const supabase = getClientOrThrow(client);
  const fixtureIdNum = ensureNumericId(fixtureId, 'fixtureId');
  const { data, error } = await supabase
    .from('fixtures')
    .select(
      `
      id,
      league_id,
      date,
      round,
      status,
      home_team:teams!home_team_id(id, name, logo),
      away_team:teams!away_team_id(id, name, logo)
    `,
    )
    .eq('id', fixtureIdNum)
    .limit(1);

  if (error) throw error;
  const row = Array.isArray(data) && data.length > 0 ? data[0] : null;
  if (!row) return null;
  const parsed = FixtureSchema.safeParse(row);
  return parsed.success ? parsed.data : null;
}
