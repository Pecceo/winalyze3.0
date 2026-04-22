// File: src/modules/match/completed/events/types/index.ts
// Descrizione: Tipi TypeScript pubblici del modulo Match Completed Events.
// Responsabilità: Esporre tipi derivati dagli schemi Zod e contratti delle props usate dagli screen.
// Utilizzo: Importati da screen, hook e altri moduli per tipizzare correttamente gli eventi.

// Import componenti/moduli interni
import type {
  MatchCompletedQueryResult,
  MatchCompletedQueryStatus,
} from '@/modules/match/completed/shared/queryContract';

import { RawEventSchema } from '../services/schemas';

// Tipi evento derivati dagli schemi Zod
export type RawEvent = ReturnType<typeof RawEventSchema.parse>;
export type MatchEventsResult = MatchCompletedQueryResult<RawEvent>;
export type MatchEventsStatus = MatchCompletedQueryStatus;

export type MatchEventsTabProps = {
  fixtureId: string | number;
  home_team_id: string | number;
  away_team_id: string | number;
};

export type EventsSections = {
  first: RawEvent[];
  second: RawEvent[];
  extraFirst: RawEvent[];
  extraSecond: RawEvent[];
  shootout: RawEvent[];
};

// Esportazioni: questi tipi definiscono l'API tipizzata del modulo verso l'esterno.
