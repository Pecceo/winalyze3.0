// File: src/modules/match/upcoming/officials/utils/lineupStatus.ts
// Descrizione: Classificazione dello stato di una formazione (ufficiale / probabile / stimata).
// Contesto: la tabella `lineups` NON ha un flag né un timestamp affidabile (last_updated è NULL).
//   L'unico segnale onesto è: fonte del dato + stato partita + finestra sul kickoff.
//   - lineup reale (tabella `lineups`): match iniziato/FT o entro OFFICIAL_WINDOW_MINUTES dal
//     kickoff => 'official'; altrimenti (upcoming, lontano dal kickoff) => 'probable'.
//   - fallback (XI ideale / frequent) => 'estimated'.
//   - nessun dato => 'none'.

export type LineupSource = 'lineups' | 'ideal' | 'frequent' | 'none';
export type LineupStatus = 'official' | 'probable' | 'estimated' | 'none';

// Finestra prima del kickoff entro cui consideriamo il lineup reale come "ufficiale".
export const OFFICIAL_WINDOW_MINUTES = 45;

export type ClassifyLineupStatusParams = {
  source: LineupSource;
  matchStarted: boolean;
  kickoff: Date | null;
  now?: Date;
};

export function classifyLineupStatus(params: ClassifyLineupStatusParams): LineupStatus {
  const { source, matchStarted, kickoff } = params;
  if (source === 'none') return 'none';
  // Qualsiasi fonte non-reale è una stima (XI ideale o formazione frequente).
  if (source !== 'lineups') return 'estimated';
  // Lineup reale: già ufficiale a match iniziato.
  if (matchStarted) return 'official';
  // Senza kickoff noto restiamo prudenti: probabile.
  if (!kickoff) return 'probable';
  const now = params.now ?? new Date();
  const minutesToKickoff = (kickoff.getTime() - now.getTime()) / 60000;
  return minutesToKickoff <= OFFICIAL_WINDOW_MINUTES ? 'official' : 'probable';
}

// Minuti mancanti al kickoff (>=0). null se kickoff assente o già passato.
export function minutesToKickoff(kickoff: Date | null, now: Date = new Date()): number | null {
  if (!kickoff) return null;
  const diff = (kickoff.getTime() - now.getTime()) / 60000;
  return diff > 0 ? diff : null;
}

// Etichetta countdown compatta (es. "2g 4h", "3h 10m", "45m"). null se non applicabile.
export function formatCountdown(kickoff: Date | null, now: Date = new Date()): string | null {
  const mins = minutesToKickoff(kickoff, now);
  if (mins === null) return null;
  const total = Math.round(mins);
  const days = Math.floor(total / (60 * 24));
  const hours = Math.floor((total % (60 * 24)) / 60);
  const minutes = total % 60;
  if (days > 0) return `${days}g ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
