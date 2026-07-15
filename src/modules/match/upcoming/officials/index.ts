// File: src/modules/match/upcoming/officials/index.ts
// Descrizione: Barrel API del modulo officials.
// Responsabilità: Esporre componenti/hook/screen pubblici.
// Utilizzo: import centralizzato dal resto dell'app.
// Barrel file — match/upcoming/officials
export { OfficialsTabScreen } from './screen/OfficialsTabScreen';

// Catena formazioni condivisa (riusata dal modulo Duelli/combined-formations):
// ufficiale -> XI ideale + sostituzione miglior disponibile -> frequent.
export { useOfficialFormations } from './hooks/useOfficialFormations';
export type { LineupStatus } from './utils/lineupStatus';
export type { ParsedPlayer as OfficialLineupPlayer } from './utils/formation';
export type { MatchDataShape as OfficialsMatchDataShape } from './types';
