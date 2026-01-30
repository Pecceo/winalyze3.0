// File: src/modules/match/completed/formations/services/queryKeys.ts
// Descrizione: Factory dei TanStack Query Keys per il modulo formations (match completed)
// Responsabilità: Esporre chiavi stabili e namespaced

export const formationsKeys = {
  root: ['match', 'completed', 'formations'] as const,
  lineups: (fixtureId: string | number) =>
    [...formationsKeys.root, 'lineups', String(fixtureId)] as const,
  playerStats: (fixtureId: string | number, playerId: string | number) =>
    [...formationsKeys.root, 'playerStats', String(fixtureId), String(playerId)] as const,
  substitutions: (fixtureId: string | number) =>
    [...formationsKeys.root, 'substitutions', String(fixtureId)] as const,
  goals: (fixtureId: string | number) =>
    [...formationsKeys.root, 'goals', String(fixtureId)] as const,
  cards: (fixtureId: string | number) =>
    [...formationsKeys.root, 'cards', String(fixtureId)] as const,
  coach: (teamId: string | number) => [...formationsKeys.root, 'coach', String(teamId)] as const,
};
