// File: src/modules/leagues/research/screens/ResearchScreen.tsx
// Descrizione: Entry point della schermata ricerca giocatori.

import React from 'react';

import { ResearchScreenContent } from './ResearchScreenContent';
import { useResearchScreenModel } from './useResearchScreenModel';

export type ResearchScreenProps = {
  leagueId: string;
  seasonId?: number | null;
};

export function ResearchScreen({ leagueId, seasonId }: ResearchScreenProps) {
  const model = useResearchScreenModel({ leagueId, seasonId });

  return <ResearchScreenContent model={model} />;
}
