// File: src/modules/match/completed/formations/utils/formation.ts
// Descrizione: Utilità per parsing e calcolo formazione, ordinamenti e flip away
// Responsabilità: Funzioni pure riutilizzabili

export type ParsedPlayer = {
  id: string | number;
  name: string;
  number?: string | number | null;
  photo?: string | null;
  team_id: string | number;
  row: number;
  col: number;
  rating?: number | null;
  goals?: number | null;
  assists?: number | null;
  captain?: boolean | null;
  eventIcons?: PlayerEventIcon[];
};

export type PlayerEventIcon = {
  key: string;
  typeId: number;
  minute: number;
};

export function playerEventIconKey(
  source: 'card' | 'goal',
  eventId: string | number | null | undefined,
  playerId: string | number | null | undefined,
  typeId: unknown,
  minute: unknown,
  role: 'assist' | 'primary' = 'primary',
): string {
  const identity =
    eventId ?? `${playerId ?? 'unknown'}-${typeId ?? 'unknown'}-${minute ?? 'unknown'}`;
  return `${source}-${identity}-${role}`;
}

export function parseRowCol(formation_field?: string | null): { row: number; col: number } | null {
  if (!formation_field) return null;
  const str = String(formation_field).trim();

  // Supporto extra (già usato in officials): "schema#r-c"
  if (str.includes('#')) {
    const afterHash = str.split('#')[1] ?? '';
    const [rStr, cStr] = afterHash.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    if (Number.isFinite(r) && Number.isFinite(c) && r >= 1 && c >= 1) return { row: r, col: c };
    return null;
  }

  const [rRaw, cRaw] = str.split(':');
  const r = Number(rRaw);
  const c = Number(cRaw);
  if (!Number.isFinite(r) || !Number.isFinite(c) || r < 1 || c < 1) return null;
  return { row: r, col: c };
}

export function sortPlayers(a: ParsedPlayer, b: ParsedPlayer): number {
  if (a.row !== b.row) return a.row - b.row;
  return a.col - b.col;
}

export function computeFormationString(players: ParsedPlayer[]): string {
  // Conta per riga, escludendo GK (row=1)
  const counts: Record<number, number> = {} as Record<number, number>;
  for (const p of players) {
    const key = p.row ?? 0;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const rows = Object.keys(counts)
    .map((k) => Number(k))
    .filter((n) => Number.isFinite(n))
    .sort((x, y) => x - y);
  const arr: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    if (row === 1) continue; // skip GK row
    arr.push(counts[row]!);
  }
  return arr.join('-');
}

export function flipForAway(players: ParsedPlayer[]): ParsedPlayer[] {
  // Inverte l'ordine delle righe per mostrare GK vicino alla propria porta lato away
  const maxRow = players.reduce((m, p) => Math.max(m, p.row ?? 0), 0);
  return players.map((p) => ({ ...p, row: maxRow - (p.row ?? 0) + 1 }));
}

export function groupByRow(players: ParsedPlayer[]): Record<number, ParsedPlayer[]> {
  const map: Record<number, ParsedPlayer[]> = {} as Record<number, ParsedPlayer[]>;
  for (const p of players) {
    const key = p.row ?? 0;
    if (!map[key]) map[key] = [];
    map[key]!.push(p);
  }
  for (const row of Object.keys(map)) {
    const idx = Number(row);
    if (!Number.isFinite(idx)) continue;
    map[idx]!.sort((a, b) => (a.col ?? 0) - (b.col ?? 0));
  }
  return map;
}

export function findMVP(home: ParsedPlayer[], away: ParsedPlayer[]) {
  const all = [...home, ...away];

  // MVP affidabile solo se esiste un rating valido (> 0).
  // Se i rating non sono disponibili, meglio non mostrare MVP che mostrarne uno "a caso".
  const withRating = all
    .map((p) => ({ p, r: Number(p.rating ?? 0) }))
    .filter((x) => Number.isFinite(x.r) && x.r > 0);

  if (withRating.length === 0) return null;

  const best = withRating.reduce((bestSoFar, cur) => (cur.r > bestSoFar.r ? cur : bestSoFar));
  return { rating: best.r, id: best.p.id };
}
