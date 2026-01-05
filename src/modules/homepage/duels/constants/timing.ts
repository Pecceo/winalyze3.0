// File: src/modules/homepage/duels/constants/timing.ts
// Descrizione: Costanti di timing (stale time, timeout) per il modulo Duels.
// Responsabilità: Centralizzare valori temporali evitando "magic numbers" nei hooks.
// Utilizzo: Importare in hooks TanStack Query.

export const STALE_LEAGUES_MS = 10 * 60 * 1000; // 10 minuti
export const STALE_TEAMS_MS = 5 * 60 * 1000; // 5 minuti
export const FIXTURE_RESOLVE_TIMEOUT_MS = 5_000; // Futuro: abort controller se superato

// NOTE: Valori soggetti a tuning in fase di profiling.
