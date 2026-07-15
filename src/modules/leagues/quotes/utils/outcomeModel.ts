// File: src/modules/leagues/quotes/utils/outcomeModel.ts
// Descrizione: Motore di normalizzazione delle quote in "outcome" coerenti tra bookmaker.
// Responsabilità: Neutralizzare le differenze di formato del DB (name null, sort_order con
//   offset per bookmaker, line su total/handicap, mercati giocatore con name=giocatore) e
//   produrre gruppi outcome pronti per la UI, con quota migliore, confronto book e value edge.
// Utilizzo: buildOutcomeView({ marketId, category, rows }) → OutcomeView.

import type { Category } from '../constants/domain';
import type { OddsRow } from '../services/schemas';

// Tipo di mercato dedotto da id/categoria/righe.
export type MarketKind =
  | 'over_under'
  | 'handicap'
  | 'player'
  | 'binary'
  | 'ternary'
  | 'correct_score'
  | 'generic';

// Tono cromatico dell'outcome (per il chip notazione).
export type OutcomeTone = 'pos' | 'neg' | 'neutral';

export type OutcomeBook = {
  id: string;
  bookmakerId: string;
  bookmakerName: string;
  value: number;
};

export type OutcomeGroup = {
  key: string;
  notation: string; // "1" | "X" | "2" | "Over" | "Under" | "Sì" | score | nome giocatore
  subtitle: string | null; // es. qualificatore giocatore ("Anytime")
  tone: OutcomeTone;
  line: number | null;
  best: OutcomeBook;
  books: OutcomeBook[]; // dedup per bookmaker, ordinati per quota desc
  bookmakerCount: number;
  valueEdge: number; // (best - consenso mediano) / consenso; 0 se pochi book
  isBestValue: boolean;
};

export type OutcomeView = {
  kind: MarketKind;
  hasLines: boolean;
  lines: number[]; // linee distinte ordinate (vuoto se non a linee)
  mainLine: number | null; // linea preselezionata (più liquida)
  groups: OutcomeGroup[];
};

const VALUE_EDGE_MIN = 0.03; // 3% sopra il consenso per marchiare "miglior valore"
const MIN_BOOKS_FOR_EDGE = 3;

function norm(value: string | null | undefined): string {
  return (value ?? '').trim().toUpperCase();
}

// Notazione scommessa: Home→1, Away→2, Draw/Tie→X (anche nelle doppie chance "Home/Draw").
export function toBetNotation(rawLabel: string): string {
  const replaced = rawLabel
    .replace(/\b(draw|tie)\b/gi, 'X')
    .replace(/\baway\b/gi, '2')
    .replace(/\bhome\b/gi, '1')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
  return replaced.length > 0 ? replaced : '—';
}

// Ordine canonico dei principali outcome; undefined → si usa il fallback su sort_order.
function canonicalRank(label: string): number | undefined {
  const n = norm(label);
  if (n === 'HOME' || n === '1') return 0;
  if (n === 'DRAW' || n === 'X' || n === 'TIE') return 1;
  if (n === 'AWAY' || n === '2') return 2;
  if (n === 'OVER') return 0;
  if (n === 'EXACTLY') return 1;
  if (n === 'UNDER') return 2;
  if (n === 'YES') return 0;
  if (n === 'NO') return 1;
  return undefined;
}

function toneFor(label: string): OutcomeTone {
  const n = norm(label);
  if (n === 'OVER' || n === 'YES') return 'pos';
  if (n === 'UNDER' || n === 'NO') return 'neg';
  return 'neutral';
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

function isPlayerRows(rows: OddsRow[]): boolean {
  const labels = new Set<string>();
  const names = new Set<string>();
  let nameEqLabel = 0;
  let withName = 0;
  for (const row of rows) {
    if (row.label) labels.add(norm(row.label));
    if (row.name) {
      names.add(norm(row.name));
      withName += 1;
      if (row.label && norm(row.name) === norm(row.label)) nameEqLabel += 1;
    }
  }
  // Mercato giocatore: molti "name" distinti (i giocatori), poche label generiche,
  // e i name non coincidono con la label.
  return withName > 0 && names.size >= labels.size * 3 && names.size >= 6 && nameEqLabel === 0;
}

// Classificazione del mercato dai dati reali (robusta alle varianti di formato).
export function classifyMarket(params: {
  category?: Category | null | undefined;
  rows: OddsRow[];
}): MarketKind {
  const { category, rows } = params;
  if (rows.length === 0) return 'generic';

  if (category === 'Giocatore' || isPlayerRows(rows)) return 'player';

  const labels = new Set(rows.map((row) => norm(row.label)));
  const hasLine = rows.some((row) => row.line !== null && row.line !== undefined);
  const isOverUnder = [...labels].every((l) => l === 'OVER' || l === 'UNDER' || l === 'EXACTLY');

  if (hasLine && isOverUnder) return 'over_under';
  if (hasLine) return 'handicap';

  // Correct score: molte label alfanumeriche (es. "2-1") senza linea.
  if (labels.size >= 6) return 'correct_score';
  if (labels.size === 3) return 'ternary';
  if (labels.size === 2) return 'binary';
  return 'generic';
}

function dedupeBooksByBookmaker(rows: OddsRow[]): OutcomeBook[] {
  const bestByBook = new Map<string, OutcomeBook>();
  for (const row of rows) {
    const current = bestByBook.get(row.bookmaker_id);
    if (!current || row.value > current.value) {
      bestByBook.set(row.bookmaker_id, {
        id: row.id,
        bookmakerId: row.bookmaker_id,
        bookmakerName: row.bookmaker_name,
        value: row.value,
      });
    }
  }
  return [...bestByBook.values()].sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.bookmakerName.localeCompare(b.bookmakerName, 'it', { sensitivity: 'base' });
  });
}

type Grouped = {
  key: string;
  notation: string;
  subtitle: string | null;
  tone: OutcomeTone;
  line: number | null;
  repLabel: string;
  repSort: number;
  rows: OddsRow[];
};

function groupRows(rows: OddsRow[], kind: MarketKind): Grouped[] {
  const buckets = new Map<string, Grouped>();
  const isPlayer = kind === 'player';

  for (const row of rows) {
    const line = row.line ?? null;
    let key: string;
    let notation: string;
    let subtitle: string | null;

    if (isPlayer) {
      const player = (row.name ?? '').trim();
      const qualifier = (row.label ?? '').trim();
      key = `p:${norm(row.name)}|${norm(row.label)}`;
      notation = player.length > 0 ? player : qualifier || '—';
      subtitle = qualifier.length > 0 ? qualifier : null;
    } else {
      const label = row.label ?? row.name ?? '';
      key = `o:${norm(label)}|${line ?? ''}`;
      notation = toBetNotation(label);
      subtitle = null;
    }

    const existing = buckets.get(key);
    if (existing) {
      existing.rows.push(row);
      if (row.sort_order !== null && row.sort_order !== undefined) {
        existing.repSort = Math.min(existing.repSort, row.sort_order);
      }
    } else {
      buckets.set(key, {
        key,
        notation,
        subtitle,
        tone: isPlayer ? 'neutral' : toneFor(row.label ?? ''),
        line,
        repLabel: row.label ?? '',
        repSort:
          row.sort_order !== null && row.sort_order !== undefined
            ? row.sort_order
            : Number.POSITIVE_INFINITY,
        rows: [row],
      });
    }
  }

  return [...buckets.values()];
}

function finalizeGroup(grouped: Grouped): OutcomeGroup {
  const books = dedupeBooksByBookmaker(grouped.rows);
  const best = books[0] ?? {
    id: '',
    bookmakerId: '',
    bookmakerName: '',
    value: 0,
  };
  const values = books.map((b) => b.value);
  const consensus = median(values);
  const valueEdge =
    books.length >= MIN_BOOKS_FOR_EDGE && consensus > 0 ? best.value / consensus - 1 : 0;

  return {
    key: grouped.key,
    notation: grouped.notation,
    subtitle: grouped.subtitle,
    tone: grouped.tone,
    line: grouped.line,
    best,
    books,
    bookmakerCount: books.length,
    valueEdge,
    isBestValue: false,
  };
}

// Ordina i gruppi standard: ordine canonico, poi rank relativo del sort_order, poi quota.
function orderStandardGroups(groups: Grouped[]): Grouped[] {
  const distinctSorts = [...new Set(groups.map((g) => g.repSort))].sort((a, b) => a - b);
  const relRank = new Map<number, number>();
  distinctSorts.forEach((value, index) => relRank.set(value, index));

  return [...groups].sort((a, b) => {
    if (a.line !== b.line) {
      const al = a.line ?? Number.POSITIVE_INFINITY;
      const bl = b.line ?? Number.POSITIVE_INFINITY;
      if (al !== bl) return al - bl;
    }
    const ca = canonicalRank(a.repLabel);
    const cb = canonicalRank(b.repLabel);
    const ra = ca ?? 10 + (relRank.get(a.repSort) ?? 0);
    const rb = cb ?? 10 + (relRank.get(b.repSort) ?? 0);
    if (ra !== rb) return ra - rb;
    return a.notation.localeCompare(b.notation, 'it', { sensitivity: 'base' });
  });
}

function pickMainLine(groupsByLine: Map<number, OutcomeGroup[]>): number | null {
  let mainLine: number | null = null;
  let bestBooks = -1;
  for (const [line, groups] of groupsByLine.entries()) {
    const books = groups.reduce((sum, g) => sum + g.bookmakerCount, 0);
    if (books > bestBooks) {
      bestBooks = books;
      mainLine = line;
    }
  }
  return mainLine;
}

// Marca "miglior valore" l'outcome con edge massimo (≥ soglia) all'interno di ciascuna linea.
function flagBestValue(groups: OutcomeGroup[]): void {
  const byLine = new Map<string, OutcomeGroup[]>();
  for (const group of groups) {
    const lineKey = group.line ?? 'none';
    const bucket = byLine.get(String(lineKey)) ?? [];
    bucket.push(group);
    byLine.set(String(lineKey), bucket);
  }
  for (const bucket of byLine.values()) {
    let top: OutcomeGroup | null = null;
    for (const group of bucket) {
      if (group.valueEdge >= VALUE_EDGE_MIN && (!top || group.valueEdge > top.valueEdge)) {
        top = group;
      }
    }
    if (top) top.isBestValue = true;
  }
}

export function buildOutcomeView(params: {
  marketId?: string | number | null | undefined;
  category?: Category | null | undefined;
  rows: OddsRow[];
}): OutcomeView {
  const { category, rows } = params;
  const kind = classifyMarket({ category, rows });
  const grouped = groupRows(rows, kind);

  if (kind === 'player') {
    // Giocatori: nessuna linea, ordinati per quota migliore crescente (più probabili prima).
    const groups = grouped.map(finalizeGroup).sort((a, b) => {
      if (a.best.value !== b.best.value) return a.best.value - b.best.value;
      return a.notation.localeCompare(b.notation, 'it', { sensitivity: 'base' });
    });
    return { kind, hasLines: false, lines: [], mainLine: null, groups };
  }

  const orderedGrouped = orderStandardGroups(grouped);
  const groups = orderedGrouped.map(finalizeGroup);
  flagBestValue(groups);

  const lines = [...new Set(groups.map((g) => g.line).filter((l): l is number => l !== null))].sort(
    (a, b) => a - b,
  );
  const hasLines = (kind === 'over_under' || kind === 'handicap') && lines.length > 0;

  let mainLine: number | null = null;
  if (hasLines) {
    const byLine = new Map<number, OutcomeGroup[]>();
    for (const group of groups) {
      if (group.line === null) continue;
      const bucket = byLine.get(group.line) ?? [];
      bucket.push(group);
      byLine.set(group.line, bucket);
    }
    mainLine = pickMainLine(byLine);
  }

  return { kind, hasLines, lines, mainLine, groups };
}

// Formatta la linea per i chip: handicap con segno (+0.5/-0.5/0), over/under numerico.
export function formatLine(line: number, kind: MarketKind): string {
  if (kind === 'handicap') {
    if (line === 0) return '0';
    return line > 0 ? `+${line}` : String(line);
  }
  return String(line);
}
