// File: src/modules/match/upcoming/headtohead/views/ClassicHeadToHeadView.tsx
// Descrizione: Testa a testa per i mercati classici.
// Responsabilità: Aggiungere al guscio comune i blocchi che esistono solo qui.
// Utilizzo: Selezionata da PreMatchHeadToHeadScreen quando la famiglia è 'classic'.

import React from 'react';

import { GoalTimingCard } from '../components/GoalTimingCard';
import { RepeatedScorelinesCard } from '../components/RepeatedScorelinesCard';
import { computeGoalTiming } from '../utils/goalTiming';

import type { HeadToHeadViewProps } from './HeadToHeadView';
import { HeadToHeadView } from './HeadToHeadView';

export type { HeadToHeadViewProps } from './HeadToHeadView';

export function ClassicHeadToHeadView({ model, homeTeam, awayTeam, rivalry }: HeadToHeadViewProps) {
  return (
    <HeadToHeadView
      model={model}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
      rivalry={rivalry}
      family="classic"
      testID="headtohead.view.classic"
      extras={({ scoped, summary }) => (
        <>
          <GoalTimingCard
            summary={computeGoalTiming(scoped)}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
          />

          <RepeatedScorelinesCard entries={summary.repeatedScorelines} />
        </>
      )}
    />
  );
}
