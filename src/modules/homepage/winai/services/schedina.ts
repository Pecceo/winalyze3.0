import {
  WinAiSchedinaPageSchema,
  WinAiSchedinaTicketSchema,
  type WinAiSchedinaKind,
  type WinAiSchedinaPage,
  type WinAiSchedinaTicket,
  type WinAiValuebetRow,
} from './schemas';

export const WINAI_SCHEDINA_DISPLAY_ORDER: WinAiSchedinaKind[] = [
  'singola',
  'doppia',
  'tris',
  'poker',
  'multipla',
  'bomba',
];

export const WINAI_SCHEDINA_BUILD_ORDER: WinAiSchedinaKind[] = [
  'bomba',
  'multipla',
  'poker',
  'tris',
  'doppia',
  'singola',
];

export const WINAI_SCHEDINA_LEG_COUNTS: Record<WinAiSchedinaKind, number> = {
  singola: 1,
  doppia: 2,
  tris: 3,
  poker: 4,
  multipla: 5,
  bomba: 6,
};

type Profile = {
  probability: number;
  value: number;
  confidence: number;
  oddFit: number;
  targetOdd: number;
  oddSpread: number;
};

type Candidate = {
  confidence: number;
  edge: number;
  ev: number;
  familyKey: string;
  pickKey: string;
  probability: number;
  row: WinAiValuebetRow;
  scores: Record<WinAiSchedinaKind, number>;
};

const SCORE_EPSILON = 0.000001;

const PROFILES: Record<WinAiSchedinaKind, Profile> = {
  singola: {
    probability: 0.28,
    value: 0.38,
    confidence: 0.2,
    oddFit: 0.14,
    targetOdd: 2.45,
    oddSpread: 2.2,
  },
  doppia: {
    probability: 0.35,
    value: 0.28,
    confidence: 0.25,
    oddFit: 0.12,
    targetOdd: 1.85,
    oddSpread: 1.15,
  },
  tris: {
    probability: 0.39,
    value: 0.22,
    confidence: 0.28,
    oddFit: 0.11,
    targetOdd: 1.75,
    oddSpread: 1,
  },
  poker: {
    probability: 0.42,
    value: 0.18,
    confidence: 0.3,
    oddFit: 0.1,
    targetOdd: 1.68,
    oddSpread: 0.9,
  },
  multipla: {
    probability: 0.45,
    value: 0.14,
    confidence: 0.32,
    oddFit: 0.09,
    targetOdd: 1.62,
    oddSpread: 0.78,
  },
  bomba: {
    probability: 0.49,
    value: 0.1,
    confidence: 0.33,
    oddFit: 0.08,
    targetOdd: 1.55,
    oddSpread: 0.7,
  },
};

function clamp(value: number, min = 0, max = 1): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function normalizeWinAiSchedinaConfidence(value: number | null | undefined): number {
  if (value === null || value === undefined || !Number.isFinite(value)) return 0;
  return clamp(value > 1 ? value / 100 : value);
}

export function resolveWinAiSchedinaExpectedValue(row: WinAiValuebetRow): number | null {
  if (row.expectedValue !== null && row.expectedValue !== undefined) return row.expectedValue;
  if (
    row.modelProbability === null ||
    row.modelProbability === undefined ||
    row.odd === null ||
    row.odd === undefined ||
    row.odd <= 1
  ) {
    return null;
  }
  return row.modelProbability * row.odd - 1;
}

export function resolveWinAiSchedinaEdge(row: WinAiValuebetRow): number | null {
  if (row.edge !== null && row.edge !== undefined) return row.edge;
  if (
    row.modelProbability === null ||
    row.modelProbability === undefined ||
    row.odd === null ||
    row.odd === undefined ||
    row.odd <= 1
  ) {
    return null;
  }
  return row.modelProbability - 1 / row.odd;
}

function normalizeValue(value: number): number {
  return clamp(value / 0.35);
}

function resolveOddFit(odd: number, profile: Profile): number {
  const spread = Math.max(0.01, profile.oddSpread);
  return clamp(1 - Math.abs(odd - profile.targetOdd) / spread);
}

function resolveFamilyKey(row: WinAiValuebetRow): string {
  const raw =
    row.marketKey?.trim() ||
    row.marketLabel?.trim() ||
    (row.marketId !== null ? `market_${row.marketId}` : null) ||
    `unknown_market_${row.fixtureId}_${row.selectionKey}_${row.total ?? 'na'}`;

  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function resolvePickKey(row: WinAiValuebetRow): string {
  const market = row.marketKey?.trim() || String(row.marketId ?? 'unknown_market');
  const total = row.total === null || row.total === undefined ? 'na' : String(row.total);
  return `${row.fixtureId}|${market}|${row.selectionKey}|${total}`.toLowerCase();
}

function resolveRowTimestamp(row: WinAiValuebetRow): number {
  const kickoff = Date.parse(row.kickoffAt ?? '');
  if (Number.isFinite(kickoff)) return kickoff;
  const created = Date.parse(row.createdAt ?? '');
  return Number.isFinite(created) ? created : 0;
}

function isFutureValuebet(row: WinAiValuebetRow, nowMs: number): boolean {
  const kickoff = Date.parse(row.kickoffAt ?? '');
  if (!Number.isFinite(kickoff)) return true;
  return kickoff >= nowMs;
}

function buildCandidate(row: WinAiValuebetRow, nowMs: number): Candidate | null {
  if (row.outcome !== 'pending') return null;
  if (!isFutureValuebet(row, nowMs)) return null;
  if (row.odd === null || row.odd === undefined || row.odd <= 1.15) return null;
  if (row.modelProbability === null || row.modelProbability === undefined) return null;

  const probability = clamp(row.modelProbability);
  const ev = resolveWinAiSchedinaExpectedValue(row);
  const edge = resolveWinAiSchedinaEdge(row);
  if (ev === null || edge === null || ev <= 0) return null;

  const confidence = normalizeWinAiSchedinaConfidence(row.confidenceScore);
  const valueScore = normalizeValue(ev);
  const scores = WINAI_SCHEDINA_DISPLAY_ORDER.reduce(
    (accumulator, kind) => {
      const profile = PROFILES[kind];
      accumulator[kind] = clamp(
        profile.probability * probability +
          profile.value * valueScore +
          profile.confidence * confidence +
          profile.oddFit * resolveOddFit(row.odd as number, profile),
      );
      return accumulator;
    },
    {} as Record<WinAiSchedinaKind, number>,
  );

  return {
    confidence,
    edge,
    ev,
    familyKey: resolveFamilyKey(row),
    pickKey: resolvePickKey(row),
    probability,
    row,
    scores,
  };
}

function compareCandidateTieBreak(
  left: Candidate,
  right: Candidate,
  kind: WinAiSchedinaKind,
): number {
  const profile = PROFILES[kind];
  const leftOddFit = resolveOddFit(left.row.odd ?? 0, profile);
  const rightOddFit = resolveOddFit(right.row.odd ?? 0, profile);
  const leftValues =
    kind === 'singola'
      ? [left.ev, left.edge, left.probability, left.confidence, leftOddFit]
      : kind === 'bomba' || kind === 'multipla'
        ? [left.probability, left.confidence, leftOddFit, left.ev, left.edge]
        : [left.confidence, left.probability, left.ev, left.edge, leftOddFit];
  const rightValues =
    kind === 'singola'
      ? [right.ev, right.edge, right.probability, right.confidence, rightOddFit]
      : kind === 'bomba' || kind === 'multipla'
        ? [right.probability, right.confidence, rightOddFit, right.ev, right.edge]
        : [right.confidence, right.probability, right.ev, right.edge, rightOddFit];

  for (let index = 0; index < leftValues.length; index += 1) {
    const delta = leftValues[index] - rightValues[index];
    if (Math.abs(delta) > SCORE_EPSILON) return delta;
  }

  const timestampDelta = resolveRowTimestamp(right.row) - resolveRowTimestamp(left.row);
  if (timestampDelta !== 0) return timestampDelta;
  return right.row.id.localeCompare(left.row.id);
}

function chooseBestCandidate(input: {
  avoidUsedFixtures: boolean;
  candidates: Candidate[];
  kind: WinAiSchedinaKind;
  selected: Candidate[];
  usedFixtureIds: Set<number>;
  usedIds: Set<string>;
  usedLeagueIds: Set<number>;
  usedMarketFamilies: Set<string>;
  usedPickKeys: Set<string>;
}): Candidate | null {
  const localLeagueCounts = new Map<number, number>();
  const localFamilyCounts = new Map<string, number>();
  for (const candidate of input.selected) {
    if (candidate.row.leagueId !== null) {
      localLeagueCounts.set(
        candidate.row.leagueId,
        (localLeagueCounts.get(candidate.row.leagueId) ?? 0) + 1,
      );
    }
    localFamilyCounts.set(
      candidate.familyKey,
      (localFamilyCounts.get(candidate.familyKey) ?? 0) + 1,
    );
  }

  let best: Candidate | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const candidate of input.candidates) {
    if (input.usedIds.has(candidate.row.id)) continue;
    if (input.usedPickKeys.has(candidate.pickKey)) continue;
    if (input.selected.some((entry) => entry.row.id === candidate.row.id)) continue;
    if (input.selected.some((entry) => entry.pickKey === candidate.pickKey)) continue;
    if (input.selected.some((entry) => entry.row.fixtureId === candidate.row.fixtureId)) continue;
    if (input.avoidUsedFixtures && input.usedFixtureIds.has(candidate.row.fixtureId)) continue;

    const leaguePenalty =
      candidate.row.leagueId !== null
        ? (localLeagueCounts.get(candidate.row.leagueId) ?? 0) * 0.055
        : 0;
    const familyPenalty = (localFamilyCounts.get(candidate.familyKey) ?? 0) * 0.075;
    const globalFixturePenalty = input.usedFixtureIds.has(candidate.row.fixtureId) ? 0.09 : 0;
    const globalLeaguePenalty =
      candidate.row.leagueId !== null && input.usedLeagueIds.has(candidate.row.leagueId)
        ? 0.025
        : 0;
    const globalFamilyPenalty = input.usedMarketFamilies.has(candidate.familyKey) ? 0.025 : 0;
    const score =
      candidate.scores[input.kind] -
      leaguePenalty -
      familyPenalty -
      globalFixturePenalty -
      globalLeaguePenalty -
      globalFamilyPenalty;

    if (
      score > bestScore + SCORE_EPSILON ||
      (best && Math.abs(score - bestScore) <= SCORE_EPSILON
        ? compareCandidateTieBreak(candidate, best, input.kind) > 0
        : !best)
    ) {
      best = candidate;
      bestScore = score;
    }
  }

  return best;
}

function buildSelectionForKind(input: {
  avoidUsedFixtures: boolean;
  candidates: Candidate[];
  kind: WinAiSchedinaKind;
  usedFixtureIds: Set<number>;
  usedIds: Set<string>;
  usedLeagueIds: Set<number>;
  usedMarketFamilies: Set<string>;
  usedPickKeys: Set<string>;
}): Candidate[] {
  const selected: Candidate[] = [];
  const requiredLegs = WINAI_SCHEDINA_LEG_COUNTS[input.kind];

  while (selected.length < requiredLegs) {
    const next = chooseBestCandidate({
      avoidUsedFixtures: input.avoidUsedFixtures,
      candidates: input.candidates,
      kind: input.kind,
      selected,
      usedFixtureIds: input.usedFixtureIds,
      usedIds: input.usedIds,
      usedLeagueIds: input.usedLeagueIds,
      usedMarketFamilies: input.usedMarketFamilies,
      usedPickKeys: input.usedPickKeys,
    });
    if (!next) break;
    selected.push(next);
  }

  return selected;
}

function buildTicketMetrics(kind: WinAiSchedinaKind, selected: Candidate[]): WinAiSchedinaTicket {
  const requiredLegs = WINAI_SCHEDINA_LEG_COUNTS[kind];
  const hasLegs = selected.length > 0;
  const combinedOdd = hasLegs
    ? selected.reduce((product, candidate) => product * (candidate.row.odd ?? 1), 1)
    : null;
  const ticketProbability = hasLegs
    ? selected.reduce((product, candidate) => product * (candidate.row.modelProbability ?? 1), 1)
    : null;
  const averageEdge = hasLegs
    ? selected.reduce((sum, candidate) => sum + candidate.edge, 0) / selected.length
    : null;
  const averageConfidence = hasLegs
    ? selected.reduce((sum, candidate) => sum + candidate.confidence, 0) / selected.length
    : null;
  const qualityScore = hasLegs
    ? selected.reduce((sum, candidate) => sum + candidate.scores[kind], 0) / selected.length
    : 0;

  return WinAiSchedinaTicketSchema.parse({
    kind,
    status: selected.length === requiredLegs ? 'ready' : 'insufficient',
    requiredLegs,
    legs: selected.map((candidate) => candidate.row),
    combinedOdd,
    ticketProbability,
    averageEdge,
    averageConfidence,
    qualityScore,
  });
}

export function buildWinAiSchedinaTickets(
  rows: WinAiValuebetRow[],
  nowMs = Date.now(),
): WinAiSchedinaTicket[] {
  const candidates = buildWinAiSchedinaCandidates(rows, nowMs);
  return buildWinAiSchedinaTicketsFromCandidates(candidates);
}

function buildWinAiSchedinaCandidates(rows: WinAiValuebetRow[], nowMs: number): Candidate[] {
  return rows
    .map((row) => buildCandidate(row, nowMs))
    .filter((candidate): candidate is Candidate => candidate !== null)
    .sort((left, right) => {
      const leftScore = Math.max(...WINAI_SCHEDINA_DISPLAY_ORDER.map((kind) => left.scores[kind]));
      const rightScore = Math.max(
        ...WINAI_SCHEDINA_DISPLAY_ORDER.map((kind) => right.scores[kind]),
      );
      if (leftScore !== rightScore) return rightScore - leftScore;
      const timestampDelta = resolveRowTimestamp(left.row) - resolveRowTimestamp(right.row);
      if (timestampDelta !== 0) return timestampDelta;
      return left.row.id.localeCompare(right.row.id);
    });
}

function buildWinAiSchedinaTicketsFromCandidates(candidates: Candidate[]): WinAiSchedinaTicket[] {
  const usedIds = new Set<string>();
  const usedFixtureIds = new Set<number>();
  const usedLeagueIds = new Set<number>();
  const usedMarketFamilies = new Set<string>();
  const usedPickKeys = new Set<string>();
  const ticketsByKind = new Map<WinAiSchedinaKind, WinAiSchedinaTicket>();

  for (const kind of WINAI_SCHEDINA_BUILD_ORDER) {
    const requiredLegs = WINAI_SCHEDINA_LEG_COUNTS[kind];
    let selected = buildSelectionForKind({
      avoidUsedFixtures: true,
      candidates,
      kind,
      usedFixtureIds,
      usedIds,
      usedLeagueIds,
      usedMarketFamilies,
      usedPickKeys,
    });

    if (selected.length < requiredLegs) {
      selected = buildSelectionForKind({
        avoidUsedFixtures: false,
        candidates,
        kind,
        usedFixtureIds,
        usedIds,
        usedLeagueIds,
        usedMarketFamilies,
        usedPickKeys,
      });
    }

    if (selected.length < requiredLegs) {
      ticketsByKind.set(kind, buildTicketMetrics(kind, []));
      continue;
    }

    for (const candidate of selected) {
      usedIds.add(candidate.row.id);
      usedFixtureIds.add(candidate.row.fixtureId);
      if (candidate.row.leagueId !== null) usedLeagueIds.add(candidate.row.leagueId);
      usedMarketFamilies.add(candidate.familyKey);
      usedPickKeys.add(candidate.pickKey);
    }

    ticketsByKind.set(kind, buildTicketMetrics(kind, selected));
  }

  return WINAI_SCHEDINA_DISPLAY_ORDER.map((kind) => {
    const ticket = ticketsByKind.get(kind);
    if (ticket) return ticket;
    return buildTicketMetrics(kind, []);
  });
}

export function buildWinAiSchedinaPage(
  rows: WinAiValuebetRow[],
  nowMs = Date.now(),
): WinAiSchedinaPage {
  const candidates = buildWinAiSchedinaCandidates(rows, nowMs);
  const tickets = buildWinAiSchedinaTicketsFromCandidates(candidates);
  return WinAiSchedinaPageSchema.parse({ tickets, candidatesCount: candidates.length });
}
