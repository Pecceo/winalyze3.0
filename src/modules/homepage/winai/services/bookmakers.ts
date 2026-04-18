import { getOddsForFixtureMarket } from '@/modules/leagues/quotes/services/queries';
import type { OddsRow } from '@/modules/leagues/quotes/services/schemas';

import type { WinAiValuebetRow } from './schemas';

export type WinAiBookmakerQuote = {
  id: string;
  bookmakerId: string;
  bookmakerName: string;
  line: number | null;
  value: number;
};

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

function normalizeToken(value: string | null | undefined): string {
  return normalizeText(value).replace(/[^a-z0-9]+/g, '');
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
): Promise<WinAiBookmakerQuote[]> {
  if (row.marketId === null || row.marketId === undefined) return [];

  const oddsRows = await getOddsForFixtureMarket(String(row.fixtureId), String(row.marketId));
  return matchWinAiBookmakerQuotes(row, oddsRows);
}
