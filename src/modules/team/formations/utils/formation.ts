// File: src/modules/team/formations/utils/formation.ts
// Descrizione: Utilità di parsing/ordinamento e calcolo modulo della formazione ideale.
// Responsabilità: Funzioni pure riusabili in service/hook e componenti.
// Utilizzo: import { transformFrequentLineups } from '../utils/formation';

// Import componenti/moduli interni
import { FORMATIONS_TEXTS } from '../constants/texts';
import type { FrequentLineupRow } from '../services/schemas';
import type { PlayerInField } from '../types';

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

// Nome e ruolo: parseFormationField — parser dei campi "row:col" provenienti da Supabase.
// Quando viene usata: in fase di trasformazione delle righe frequent_lineups.
// Note tecniche: clampa i valori per evitare coordinate invalide.
export function parseFormationField(s: string): { row: number; col: number } {
  const parts = String(s).split(':');
  const r = clamp(Number(parts[0] ?? 0), 0, 20);
  const c = clamp(Number(parts[1] ?? 0), 0, 20);
  return { row: Number.isFinite(r) ? r : 0, col: Number.isFinite(c) ? c : 0 };
}

// Nome e ruolo: transformFrequentLineups — converte le righe raw in struttura dominio.
// Quando viene usata: all'interno del service getIdealFormation prima di restituire i dati.
// Note tecniche: ordina i giocatori per riga/colonna e costruisce il modulo (es. 4-3-3).
export function transformFrequentLineups(rows: FrequentLineupRow[]): {
  players: PlayerInField[];
  formation: string;
} {
  if (!Array.isArray(rows) || rows.length === 0) return { players: [], formation: '' };

  const players: PlayerInField[] = rows.map((lineup) => {
    const { row, col } = parseFormationField(lineup.formation_field);
    return {
      id: lineup.player_id,
      name: lineup.player?.display_name ?? FORMATIONS_TEXTS.fallbackPlayerName,
      number: lineup.player?.jersey ?? FORMATIONS_TEXTS.fallbackJerseyNumber,
      photo: lineup.player?.image_path ?? null,
      row,
      col,
      team_id: lineup.team_id,
    };
  });

  players.sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

  const rowCounts: Record<number, number> = {};
  for (const p of players) rowCounts[p.row] = (rowCounts[p.row] ?? 0) + 1;

  const sortedRows = Object.keys(rowCounts)
    .map(Number)
    .sort((a, b) => a - b);

  const formationParts: number[] = [];
  for (let i = 1; i < sortedRows.length; i++) {
    formationParts.push(rowCounts[sortedRows[i]]);
  }

  return { players, formation: formationParts.join('-') };
}

// Nome e ruolo: groupPlayersByRow — raggruppa i giocatori per riga del campo.
// Quando viene usata: nei componenti di presentazione per generare le righe.
// Note tecniche: mantiene l'ordinamento per colonna all'interno della riga.
// Performance: memoization semplice basata su riferimento dell'array e lunghezza.
export function groupPlayersByRow(players: PlayerInField[]): Record<number, PlayerInField[]> {
  // Funzione pura: nessuna cache interna. Demandiamo memoization al chiamante (es. useMemo nello screen).
  const map: Record<number, PlayerInField[]> = {};
  for (const p of players) {
    (map[p.row] ||= []).push(p);
  }
  for (const r of Object.keys(map)) map[Number(r)].sort((a, b) => a.col - b.col);
  return map;
}
