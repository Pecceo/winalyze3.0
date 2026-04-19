import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { OddsRowSchema, type OddsRow } from '@/modules/leagues/quotes/services/schemas';

import type { WinAiValuebetRow } from './schemas';

export type WinAiBookmakerQuote = {
  id: string;
  bookmakerId: string;
  bookmakerName: string;
  line: number | null;
  value: number;
};

type BookmakerLookupOptions = {
  client?: SupabaseClientType;
  timeoutMs?: number;
};

const LOG_SCOPE = 'Homepage.WinAI.Bookmakers';
const BOOKMAKER_LOOKUP_TIMEOUT_MS = 8000;
const BOOKMAKER_ODDS_LIMIT = 500;

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

function normalizeToken(value: string | null | undefined): string {
  return normalizeText(value).replace(/[^a-z0-9]+/g, '');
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

function buildSelectionAliases(selectionKey: string): string[] {
  const normalized = normalizeText(selectionKey);
  const token = normalizeToken(selectionKey);
  const aliases = new Set<string>([normalized, token]);

  if (token === 'home') {
    aliases.add('1');
    aliases.add('home');
  } else if (token === 'draw' || token === 'tie') {
    aliases.add('x');
    aliases.add('draw');
    aliases.add('tie');
  } else if (token === 'away') {
    aliases.add('2');
    aliases.add('away');
  } else if (token === 'over') {
    aliases.add('over');
  } else if (token === 'under') {
    aliases.add('under');
  } else if (token === 'yes') {
    aliases.add('yes');
  } else if (token === 'no') {
    aliases.add('no');
  }

  return Array.from(aliases).filter(Boolean);
}

function isSameLine(left: number | null | undefined, right: number | null | undefined): boolean {
  if (left === null || left === undefined) return right === null || right === undefined;
  if (right === null || right === undefined) return false;
  return Math.abs(left - right) < 0.001;
}

function matchesSelection(odd: OddsRow, selectionKey: string): boolean {
  const aliases = buildSelectionAliases(selectionKey);
  const haystack = `${normalizeText(odd.label)} ${normalizeText(odd.name)} ${normalizeToken(odd.label)} ${normalizeToken(odd.name)}`;

  return aliases.some((alias) => haystack.includes(alias));
}

function buildCanonicalFields(odd: Pick<OddsRow, 'label' | 'name'>): string[] {
  return Array.from(
    new Set(
      [normalizeText(odd.label), normalizeText(odd.name)].filter((value) => value.length > 0),
    ),
  ).sort();
}

function matchesCanonicalSignature(candidate: OddsRow, canonical: OddsRow): boolean {
  if (!isSameLine(candidate.line, canonical.line)) return false;

  const canonicalFields = buildCanonicalFields(canonical);
  const candidateFields = buildCanonicalFields(candidate);
  if (canonicalFields.length === 0 || candidateFields.length === 0) return false;

  const smaller =
    canonicalFields.length <= candidateFields.length ? canonicalFields : candidateFields;
  const larger =
    canonicalFields.length <= candidateFields.length ? candidateFields : canonicalFields;

  return smaller.every((field) => larger.includes(field));
}

function mapQuotes(rows: OddsRow[]): WinAiBookmakerQuote[] {
  return rows.map((row) => ({
    id: row.id,
    bookmakerId: row.bookmaker_id,
    bookmakerName: row.bookmaker_name,
    line: row.line ?? null,
    value: row.value,
  }));
}

function mapPremiumOddsRows(rows: unknown[]): OddsRow[] {
  const mapped: OddsRow[] = [];

  for (const row of rows) {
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

    const parsed = OddsRowSchema.safeParse({
      id: raw.id,
      fixture_id: raw.fixture_id,
      market_id: raw.market_id,
      bookmaker_id: raw.bookmaker_id,
      bookmaker_name: String(raw.bookmaker?.name ?? '').trim(),
      sort_order: Number.isFinite(sortOrderNum) ? sortOrderNum : null,
      label: typeof raw.label === 'string' ? raw.label : null,
      name: typeof raw.name === 'string' ? raw.name : null,
      line: Number.isFinite(lineNum) ? lineNum : null,
      probability: parseProbability(raw.probability),
      value: oddValue,
    });

    if (parsed.success) mapped.push(parsed.data);
  }

  return mapped;
}

function getClientOrThrow(client?: SupabaseClientType): SupabaseClientType {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    throw new Error(`${LOG_SCOPE}: Supabase client non inizializzato`);
  }
  return resolved;
}

async function fetchPremiumOddsForFixtureMarket(
  fixtureId: number,
  marketId: number,
  opts: BookmakerLookupOptions = {},
): Promise<OddsRow[]> {
  const supabase = getClientOrThrow(opts.client);
  const controller = new AbortController();
  const timeoutMs = Math.max(1000, opts.timeoutMs ?? BOOKMAKER_LOOKUP_TIMEOUT_MS);
  let timedOut = false;
  let timeout: ReturnType<typeof setTimeout> | null = null;

  let request = supabase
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
    .eq('fixture_id', fixtureId)
    .eq('market_id', marketId)
    .eq('stopped', false)
    .limit(BOOKMAKER_ODDS_LIMIT);

  if (
    typeof (request as { abortSignal?: (signal: AbortSignal) => typeof request }).abortSignal ===
    'function'
  ) {
    request = (
      request as unknown as { abortSignal: (signal: AbortSignal) => typeof request }
    ).abortSignal(controller.signal);
  }

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
        reject(new Error('Bookmaker lookup timeout'));
      }, timeoutMs);
    });

    const { data, error } = await Promise.race([request, timeoutPromise]);

    if (error) {
      logger.error(`${LOG_SCOPE}.Error`, {
        reason: 'query-error',
        message: error.message,
        fixtureId,
        marketId,
      });
      throw error;
    }

    return mapPremiumOddsRows(data ?? []);
  } catch (error) {
    logger.error(`${LOG_SCOPE}.Error`, {
      reason:
        timedOut || (error as Error | undefined)?.name === 'AbortError' ? 'timeout' : 'exception',
      message: error instanceof Error ? error.message : String(error),
      fixtureId,
      marketId,
    });
    throw error;
  } finally {
    if (timeout) clearTimeout(timeout);
    controller.abort();
  }
}

export function matchWinAiBookmakerQuotes(
  row: WinAiValuebetRow,
  oddsRows: OddsRow[],
): WinAiBookmakerQuote[] {
  const canonicalOdd =
    row.oddId !== null && row.oddId !== undefined
      ? oddsRows.find((odd) => odd.id === String(row.oddId))
      : null;

  const canonicalMatches = canonicalOdd
    ? oddsRows.filter((odd) => matchesCanonicalSignature(odd, canonicalOdd))
    : [];

  const sameLine =
    row.total !== null && row.total !== undefined
      ? oddsRows.filter((odd) => isSameLine(odd.line, row.total))
      : oddsRows;

  const strictMatches = sameLine.filter((odd) => matchesSelection(odd, row.selectionKey));
  const fallbackMatches = oddsRows.filter((odd) => matchesSelection(odd, row.selectionKey));
  const source =
    canonicalMatches.length > 0
      ? canonicalMatches
      : strictMatches.length > 0
        ? strictMatches
        : sameLine.length > 0
          ? sameLine
          : fallbackMatches;

  const deduped = new Map<string, WinAiBookmakerQuote>();

  mapQuotes(source).forEach((quote) => {
    const key = `${quote.bookmakerId}|${quote.value}|${quote.line ?? 'line'}`;
    if (!deduped.has(key)) deduped.set(key, quote);
  });

  return Array.from(deduped.values()).sort((left, right) => {
    if (right.value !== left.value) return right.value - left.value;
    return left.bookmakerName.localeCompare(right.bookmakerName, undefined, {
      sensitivity: 'base',
    });
  });
}

export async function fetchWinAiBookmakerQuotes(
  row: WinAiValuebetRow,
  opts: BookmakerLookupOptions = {},
): Promise<WinAiBookmakerQuote[]> {
  if (row.marketId === null || row.marketId === undefined) return [];

  const oddsRows = await fetchPremiumOddsForFixtureMarket(row.fixtureId, row.marketId, opts);
  return matchWinAiBookmakerQuotes(row, oddsRows);
}
