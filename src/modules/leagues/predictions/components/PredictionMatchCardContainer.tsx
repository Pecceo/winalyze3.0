// File: src/modules/leagues/predictions/components/PredictionMatchCardContainer.tsx
// Description: Container component that wires fixture card with lazy query state.

import React from 'react';

import { useFixturePredictions } from '../hooks/useFixturePredictions';
import type { PredictionFixture } from '../types';

import { PredictionMatchCard } from './PredictionMatchCard';

function isFinalStatus(status: string) {
  const normalized = status.trim().toUpperCase();
  return normalized === 'FT' || normalized === 'AET' || normalized === 'PEN';
}

export function PredictionMatchCardContainer({
  fixture,
  expanded,
  onToggle,
}: {
  fixture: PredictionFixture;
  expanded: boolean;
  onToggle: () => void;
}) {
  const shouldAutoLoad = expanded || isFinalStatus(fixture.status);
  const q = useFixturePredictions(fixture, shouldAutoLoad);

  return (
    <PredictionMatchCard
      fixture={fixture}
      expanded={expanded}
      onTogglePredictions={onToggle}
      predictions={q.data ?? []}
      loadingPredictions={q.isLoading}
      refreshingPredictions={q.isFetching && !q.isLoading}
      predictionsError={q.error ?? null}
      onRetryPredictions={() => {
        void q.refetch();
      }}
    />
  );
}
