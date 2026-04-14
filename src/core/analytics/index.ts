// File: src/core/analytics/index.ts
// Descrizione: Wrapper per tracciamento analytics indipendente dall'SDK (es. PostHog).
// Responsabilità: Esporre API sicure `track(event, props)` e set di integrazione runtime.
// Utilizzo: import { track, EventName } from '@/src/core/analytics'.

// Nota: Durante l'integrazione progressiva dei moduli, consentiamo qualsiasi nome evento.
// In futuro potremo re-stringere a una unione di literal types generata dal dominio.
export type EventName = string;

// Interfaccia minimale compatibile con PostHog/Segment.
export type AnalyticsClientLike = {
  capture: (event: string, properties?: Record<string, unknown>) => void;
  identify?: (distinctId: string, properties?: Record<string, unknown>) => void;
};

let client: AnalyticsClientLike | null = null;
const suppressedDevEventPrefixes = ['Leagues.Predictions.'];

function shouldSuppressAnalyticsConsole(event: EventName) {
  const normalized = event.toLowerCase();
  return suppressedDevEventPrefixes.some((prefix) => normalized.startsWith(prefix.toLowerCase()));
}

export function setAnalyticsClient(next: AnalyticsClientLike | null) {
  client = next;
}

// In futuro, integrare PostHog/Segment qui. Per ora: no-op sicuro.
export function track(event: EventName, props?: Record<string, unknown>) {
  try {
    if (client) {
      client.capture(event, props);
      return;
    }
  } catch {
    // fall-through to console in dev
  }
  if (process.env.NODE_ENV !== 'production' && !shouldSuppressAnalyticsConsole(event)) {
    const info = globalThis.console?.info;
    if (typeof info === 'function') {
      info.call(globalThis.console, '[Analytics]', event, props ?? {});
    }
  }
}
