// File: src/modules/match/upcoming/headtohead/views/StatisticsHeadToHeadView.tsx
// Descrizione: Testa a testa per i mercati statistici.
// Responsabilità: Rendere il guscio comune senza blocchi aggiuntivi.
// Utilizzo: Selezionata da PreMatchHeadToHeadScreen quando la famiglia è 'statistics'.

import React from 'react';

import type { HeadToHeadViewProps } from './HeadToHeadView';
import { HeadToHeadView } from './HeadToHeadView';

export function StatisticsHeadToHeadView({
  model,
  homeTeamName,
  awayTeamName,
}: HeadToHeadViewProps) {
  return (
    <HeadToHeadView
      model={model}
      homeTeamName={homeTeamName}
      awayTeamName={awayTeamName}
      family="statistics"
      testID="headtohead.view.statistics"
    />
  );
}
