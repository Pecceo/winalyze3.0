// File: src/modules/match/completed/events/utils/events.ts
// Descrizione: Utility pure per la gestione e classificazione degli eventi di match completato.
// Responsabilità: Fornire costanti di tipo evento e funzioni helper per minuto, team e raggruppamento per tempo.
// Utilizzo: Usato da hook e componenti del modulo per incapsulare la logica di dominio sugli eventi.

// Import componenti/moduli interni
import type { RawEvent } from '../types';

// Costanti tipo evento
export const EVENT_TYPE = {
  VAR: 10,
  OWN_GOAL: 15,
  SUBSTITUTION: 18,
  PENALTY_SHOOTOUT_MISS: 22,
  PENALTY_SHOOTOUT_GOAL: 23,
} as const;

// Nome e ruolo: toMinuteNumber — normalizza il minuto evento in un numero o null.
export function toMinuteNumber(min: unknown): number | null {
  if (min === null || min === undefined) return null;
  if (typeof min === 'number') return Number.isFinite(min) ? min : null;
  if (typeof min === 'string') {
    const n = parseInt(min, 10);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

// Nome e ruolo: formatMinuteLabel — restituisce una stringa pronta per la UI (es. "45+2’", "90’").
// Nota: preserva il recupero se il backend invia stringhe tipo "45+2".
export function formatMinuteLabel(min: unknown): string {
  if (min === null || min === undefined) return '';
  if (typeof min === 'string') {
    const trimmed = min.trim();
    return trimmed ? `${trimmed}’` : '';
  }
  if (typeof min === 'number') {
    return Number.isFinite(min) ? `${min}’` : '';
  }
  const asNum = toMinuteNumber(min);
  return asNum === null ? '' : `${asNum}’`;
}

export function formatEventMinuteLabel(event: RawEvent): string {
  if (isPenaltyShootoutEvent(event)) {
    return '';
  }
  return formatMinuteLabel(event.minute);
}

// Nome e ruolo: isOwnGoal — true se l'evento rappresenta un autogol.
export function isOwnGoal(event: RawEvent): boolean {
  return event?.type?.id === EVENT_TYPE.OWN_GOAL;
}

export function isPenaltyShootoutEvent(event: RawEvent): boolean {
  return (
    event?.type?.id === EVENT_TYPE.PENALTY_SHOOTOUT_MISS ||
    event?.type?.id === EVENT_TYPE.PENALTY_SHOOTOUT_GOAL
  );
}

// Nome e ruolo: isHomeTeamEvent — determina se l'evento è associato alla squadra di casa, con flip per autogol.
export function isHomeTeamEvent(event: RawEvent, homeTeamId: string | number): boolean {
  const playerTeamId = event?.player?.team_id;
  const participantTeamId = event?.participant_id;

  if (isOwnGoal(event)) {
    if (playerTeamId !== null && playerTeamId !== undefined) {
      return String(playerTeamId) !== String(homeTeamId); // flip
    }
    return String(participantTeamId) === String(homeTeamId);
  }

  const teamId = participantTeamId ?? playerTeamId;
  return String(teamId) === String(homeTeamId);
}

// Nome e ruolo: groupEventsByPeriod — separa gli eventi per tempi regolamentari, supplementari e rigori.
export function groupEventsByPeriod(events: RawEvent[]) {
  const first: RawEvent[] = [];
  const second: RawEvent[] = [];
  const extraFirst: RawEvent[] = [];
  const extraSecond: RawEvent[] = [];
  const shootout: RawEvent[] = [];

  for (const ev of events) {
    if (isPenaltyShootoutEvent(ev)) {
      shootout.push(ev);
      continue;
    }

    const m = toMinuteNumber(ev.minute);
    if (m === null) continue;
    if (m <= 45) first.push(ev);
    else if (m <= 90) second.push(ev);
    else if (m <= 105) extraFirst.push(ev);
    else extraSecond.push(ev);
  }
  return { first, second, extraFirst, extraSecond, shootout } as const;
}

export const groupByHalf = groupEventsByPeriod;

// Tipi evento che incrementano il punteggio a tabellone (gol, autogol, rigore segnato).
// I rigori della lotteria finale (22/23) NON contano nel punteggio: restano nella sezione dedicata.
export const GOAL_EVENT_TYPES = new Set<number>([14, 15, 16]);

// Nome e ruolo: EventCategory — classificazione semantica dell'evento per la resa visiva (colore/chip).
export type EventCategory =
  | 'goal'
  | 'ownGoal'
  | 'penaltyMissed'
  | 'yellow'
  | 'red'
  | 'substitution'
  | 'var'
  | 'other';

// Nome e ruolo: resolveEventCategory — mappa il type.id grezzo in una categoria stabile e testabile.
export function resolveEventCategory(event: RawEvent): EventCategory {
  switch (event?.type?.id) {
    case 14:
    case 16:
    case 23:
      return 'goal';
    case EVENT_TYPE.OWN_GOAL:
      return 'ownGoal';
    case 17:
    case EVENT_TYPE.PENALTY_SHOOTOUT_MISS:
      return 'penaltyMissed';
    case 19:
      return 'yellow';
    case 20:
    case 21:
    case 1608:
    case 1610:
    case 1611:
    case 1612:
      return 'red';
    case EVENT_TYPE.SUBSTITUTION:
      return 'substitution';
    case EVENT_TYPE.VAR:
      return 'var';
    default:
      return 'other';
  }
}

// Nome e ruolo: computeRunningScore — punteggio progressivo a ogni gol, con flip autogol.
// Attende gli eventi in ordine cronologico; salta i rigori della lotteria (fuori dal punteggio match).
// Restituisce una mappa id-evento -> { home, away } valida solo per gli eventi-gol.
export function computeRunningScore(
  events: RawEvent[],
  homeTeamId: string | number,
): Map<string, { home: number; away: number }> {
  const map = new Map<string, { home: number; away: number }>();
  let home = 0;
  let away = 0;
  for (const event of events) {
    if (isPenaltyShootoutEvent(event)) continue;
    const typeId = event?.type?.id;
    if (typeId === undefined || typeId === null || !GOAL_EVENT_TYPES.has(typeId)) continue;
    if (isHomeTeamEvent(event, homeTeamId)) home += 1;
    else away += 1;
    map.set(String(event.id), { home, away });
  }
  return map;
}

// Esportazioni: le utility qui definite sono usate trasversalmente nel modulo per mantenere la logica di dominio centralizzata.
