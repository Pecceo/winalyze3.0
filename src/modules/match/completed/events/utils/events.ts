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
  const playerIsHome = String(playerTeamId) === String(homeTeamId);
  if (isOwnGoal(event)) return !playerIsHome; // flip
  return playerIsHome;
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

// Esportazioni: le utility qui definite sono usate trasversalmente nel modulo per mantenere la logica di dominio centralizzata.
