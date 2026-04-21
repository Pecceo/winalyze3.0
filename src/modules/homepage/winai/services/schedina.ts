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
  edge: number;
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
  row: WinAiValuebetRow;
  scores: Record<WinAiSchedinaKind, number>;
};

const PROFILES: Record<WinAiSchedinaKind, Profile> = {
  singola: {
    probability: 0.24,
    value: 0.38,
    edge: 0.18,
    confidence: 0.14,
    oddFit: 0.06,
    targetOdd: 2.45,
    oddSpread: 2.2,
  },
  doppia: {
    probability: 0.31,
    value: 0.27,
    edge: 0.16,
    confidence: 0.2,
    oddFit: 0.06,
    targetOdd: 1.85,
    oddSpread: 1.15,
  },
  tris: {
    probability: 0.34,
    value: 0.23,
    edge: 0.15,
    confidence: 0.22,
    oddFit: 0.06,
    targetOdd: 1.75,
    oddSpread: 1,
  },
  poker: {
    probability: 0.37,
    value: 0.19,
    edge: 0.14,
    confidence: 0.24,
    oddFit: 0.06,
    targetOdd: 1.68,
    oddSpread: 0.9,
  },
  multipla: {
    probability: 0.4,
    value: 0.15,
    edge: 0.13,
    confidence: 0.26,
    oddFit: 0.06,
    targetOdd: 1.62,
    oddSpread: 0.78,
  },
  bomba: {
    probability: 0.44,
    value: 0.11,
    edge: 0.12,
    confidence: 0.27,
    oddFit: 0.06,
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

function normalizeEdge(value: number): number {
  return clamp(value / 0.18);
}

function resolveOddFit(odd: number, profile: Profile): number {
  return clamp(1 - Math.abs(odd - profile.targetOdd) / profile.oddSpread);
}

function resolveFamilyKey(row: WinAiValuebetRow): string {
  const raw = row.marketKey ?? row.marketLabel ?? String(row.marketId ?? 'market');
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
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
  const edgeScore = normalizeEdge(edge);
  const scores = WINAI_SCHEDINA_DISPLAY_ORDER.reduce(
    (accumulator, kind) => {
      const profile = PROFILES[kind];
      accumulator[kind] = clamp(
        profile.probability * probability +
          profile.value * valueScore +
          profile.edge * edgeScore +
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
    row,
    scores,
  };
}

function chooseBestCandidate(input: {
  candidates: Candidate[];
  kind: WinAiSchedinaKind;
  selected: Candidate[];
  usedFixtureIds: Set<number>;
  usedIds: Set<string>;
  usedLeagueIds: Set<number>;
  usedMarketFamilies: Set<string>;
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
    if (input.selected.some((entry) => entry.row.id === candidate.row.id)) continue;
    if (input.selected.some((entry) => entry.row.fixtureId === candidate.row.fixtureId)) continue;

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

    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }

  return best;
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
  const candidates = rows
    .map((row) => buildCandidate(row, nowMs))
    .filter((candidate): candidate is Candidate => candidate !== null)
    .sort((left, right) => {
      const leftScore = Math.max(...WINAI_SCHEDINA_DISPLAY_ORDER.map((kind) => left.scores[kind]));
      const rightScore = Math.max(
        ...WINAI_SCHEDINA_DISPLAY_ORDER.map((kind) => right.scores[kind]),
      );
      if (leftScore !== rightScore) return rightScore - leftScore;
      return resolveRowTimestamp(left.row) - resolveRowTimestamp(right.row);
    });

  const usedIds = new Set<string>();
  const usedFixtureIds = new Set<number>();
  const usedLeagueIds = new Set<number>();
  const usedMarketFamilies = new Set<string>();
  const ticketsByKind = new Map<WinAiSchedinaKind, WinAiSchedinaTicket>();

  for (const kind of WINAI_SCHEDINA_BUILD_ORDER) {
    const selected: Candidate[] = [];
    const requiredLegs = WINAI_SCHEDINA_LEG_COUNTS[kind];

    while (selected.length < requiredLegs) {
      const next = chooseBestCandidate({
        candidates,
        kind,
        selected,
        usedFixtureIds,
        usedIds,
        usedLeagueIds,
        usedMarketFamilies,
      });
      if (!next) break;
      selected.push(next);
    }

    for (const candidate of selected) {
      usedIds.add(candidate.row.id);
      usedFixtureIds.add(candidate.row.fixtureId);
      if (candidate.row.leagueId !== null) usedLeagueIds.add(candidate.row.leagueId);
      usedMarketFamilies.add(candidate.familyKey);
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
  const tickets = buildWinAiSchedinaTickets(rows, nowMs);
  const candidatesCount = rows.filter((row) => buildCandidate(row, nowMs) !== null).length;
  return WinAiSchedinaPageSchema.parse({ tickets, candidatesCount });
}
