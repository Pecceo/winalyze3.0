// File: src/modules/leagues/performance/context/PerformanceProvider.tsx
// Descrizione: Context per condividere stato/azioni del modulo Performance evitando prop drilling.

import React, { createContext, useContext, type PropsWithChildren } from 'react';

import { useTeamPerformance } from '../hooks/useTeamPerformance';

export type PerformanceContextValue = ReturnType<typeof useTeamPerformance>;

const PerformanceContext = createContext<PerformanceContextValue | null>(null);

export function PerformanceProvider({
  leagueId,
  seasonId,
  children,
}: PropsWithChildren<{ leagueId: string; seasonId?: string | number | null }>) {
  const value = useTeamPerformance(leagueId, seasonId);
  return <PerformanceContext.Provider value={value}>{children}</PerformanceContext.Provider>;
}

export function usePerformance(): PerformanceContextValue {
  const ctx = useContext(PerformanceContext);
  if (!ctx) throw new Error('usePerformance must be used within PerformanceProvider');
  return ctx;
}

// Esportazioni: PerformanceProvider, usePerformance
