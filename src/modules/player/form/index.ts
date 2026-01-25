// File: src/modules/player/form/index.ts
// Descrizione: Barrel file del modulo Player/Form.
// Responsabilità: Esporre l'API pubblica del modulo (Screen, hook e tipi).
// Utilizzo: importare dal modulo per usare la tab, l'hook e i tipi.

export { PlayerFormTabScreen } from './screens/PlayerFormTabScreen';
export { usePlayerForm } from './hooks/usePlayerForm';
export * from './types';
// DX: esportiamo componenti riutilizzabili
export { MatchesList } from './components/MatchesList';
export { MatchCard } from './components/MatchCard';
export { PlayerMatchStatsModal } from './components/PlayerMatchStatsModal';
