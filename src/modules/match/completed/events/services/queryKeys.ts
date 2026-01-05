// File: src/modules/match/completed/events/services/queryKeys.ts
// Descrizione: Factory delle query keys TanStack Query per il modulo Match Completed Events.
// Responsabilità: Definire chiavi tipizzate e stabili per le query degli eventi.
// Utilizzo: Usato dagli hook di fetching (es. useMatchEvents) per creare le queryKey.

// Import helper/utilità
export const queryKeys = {
  matchCompletedEvents: (fixtureId: string | number) =>
    ['match', 'completed', 'events', String(fixtureId)] as const,
};

// Esportazioni: queryKeys espone le chiavi standardizzate per il modulo events.
