// File: src/modules/leagues/matchday/screens/MatchdayScreen.tsx
// Descrizione: Entry point della tab "Giornata".

import React from 'react';

import { MatchdayScreenContent } from './MatchdayScreenContent';
import { useMatchdayScreenModel } from './useMatchdayScreenModel';

export interface MatchdayScreenProps {
  leagueId: string;
  seasonId?: number | string | null;
  isDomesticCup?: boolean;
}

export function MatchdayScreen(props: MatchdayScreenProps) {
  const model = useMatchdayScreenModel(props);

  return <MatchdayScreenContent model={model} />;
}
