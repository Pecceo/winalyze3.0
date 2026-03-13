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
  MarketSchema,
  MarketsListSchema,
  OddsRowSchema,
  type Fixture,
  type Market,
  type OddsRow,
} from './schemas';

const LOG_SCOPE = SCOPE_KEY;
const fetchEvent = (suffix: string) => `${FETCH_SCOPE}.${suffix}`;
const INVALID_INPUT_EVENT = `${SCOPE}.Input.InvalidId` as const;
const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN']);
const PAGE_SIZE = 1000;
const FIXTURE_IN_CHUNK = 200;

type NumericIdKind = 'leagueId' | 'fixtureId' | 'marketId';

function ensureNumericId(raw: string, kind: NumericIdKind) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    const error = new Error(`Invalid ${kind}: expected numeric`);
    track(INVALID_INPUT_EVENT, { scope: LOG_SCOPE, kind, raw });
    throw error;
  }
  return parsed;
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

function isFinalStatus(status: unknown): boolean {
  const normalized = String(status ?? '')
    .trim()
    .toUpperCase();
  return normalized ? FINAL_STATUSES.has(normalized) : false;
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

function chunk<T>(items: T[], size: number): T[][] {
  if (size <= 0) return [items];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

export async function getUpcomingMatchesForNextRound(
  leagueId: string,
  client?: SupabaseClientType,
): Promise<Fixture[]> {
  const supabase = getClientOrThrow(client);
  const refs = buildAnalyticsRefs({ leagueId });
  const leagueIdNum = ensureNumericId(leagueId, 'leagueId');

  const { data: fixturesData, error: fixturesError } = await supabase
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
    .eq('league_id', leagueIdNum)
    .order('date', { ascending: true });

  if (fixturesError) {
    logger.error(`${LOG_SCOPE}: fixtures fetch error`, fixturesError);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      step: 'fixtures',
      ...refs,
    });
    throw fixturesError;
  }

  const parsedFixtures = FixturesListSchema.safeParse(fixturesData ?? []);
  if (!parsedFixtures.success) {
    logger.error(`${LOG_SCOPE}: invalid fixtures payload`, parsedFixtures.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'validation-failed',
      step: 'fixtures-parse',
      ...refs,
    });
    throw new Error('Invalid fixtures data for upcoming matches');
  }

  const fixtures = parsedFixtures.data;
  if (fixtures.length === 0) {
    track(fetchEvent('Empty'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'no-fixtures-for-league',
      ...refs,
    });
    return [];
  }

  // Mostra solo fixture non concluse (es. FT/AET/PEN escluse).
  const openFixtures = fixtures.filter((fixture) => !isFinalStatus(fixture.status));
  if (openFixtures.length === 0) {
    track(fetchEvent('Empty'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'no-open-fixtures',
      ...refs,
    });
    return [];
  }

  const fixtureIdsWithOdds = new Set<number>();
  const openFixtureIds = openFixtures
    .map((fixture) => Number(fixture.id))
    .filter((fixtureId) => Number.isFinite(fixtureId));

  for (const fixtureIdsChunk of chunk(openFixtureIds, FIXTURE_IN_CHUNK)) {
    if (fixtureIdsChunk.length === 0) continue;
    let page = 0;
    while (true) {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data: oddsRefsData, error: oddsRefsError } = await supabase
        .from('premium_odds')
        .select('fixture_id')
        .in('fixture_id', fixtureIdsChunk)
        .eq('stopped', false)
        .range(from, to);

      if (oddsRefsError) {
        logger.error(`${LOG_SCOPE}: premium_odds fixture refs fetch error`, oddsRefsError);
        track(fetchEvent('Error'), {
          scope: LOG_SCOPE,
          kind: 'matches',
          step: 'odds-fixture-refs',
          ...refs,
        });
        throw oddsRefsError;
      }

      const rows = oddsRefsData ?? [];
      for (const row of rows) {
        const fixtureIdNum = Number((row as { fixture_id?: unknown }).fixture_id);
        if (!Number.isFinite(fixtureIdNum)) continue;
        fixtureIdsWithOdds.add(fixtureIdNum);
      }

      if (rows.length < PAGE_SIZE) break;
      page += 1;
    }
  }

  if (fixtureIdsWithOdds.size === 0) {
    track(fetchEvent('Empty'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      reason: 'no-odds-fixtures-for-league',
      ...refs,
    });
    return [];
  }

  const sortedFixtures = openFixtures
    .filter((fixture) => fixtureIdsWithOdds.has(Number(fixture.id)))
    .sort((a, b) => toDateMs(a.date) - toDateMs(b.date));
  track(fetchEvent(sortedFixtures.length > 0 ? 'Success' : 'Empty'), {
    scope: LOG_SCOPE,
    kind: 'matches',
    count: sortedFixtures.length,
    reason: sortedFixtures.length > 0 ? undefined : 'no-valid-fixtures',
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
    const bookmakerIdNum = Number(raw.bookmaker_id);
    const normalizedSortOrder = Number.isFinite(sortOrderNum) ? sortOrderNum : null;
    const adjustedSortOrder =
      normalizedSortOrder !== null && bookmakerIdNum === 2
        ? normalizedSortOrder + 1
        : normalizedSortOrder;

    const payload = {
      id: raw.id,
      fixture_id: raw.fixture_id,
      market_id: raw.market_id,
      bookmaker_id: raw.bookmaker_id,
      bookmaker_name: String(raw.bookmaker?.name ?? '').trim(),
      sort_order: adjustedSortOrder,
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
