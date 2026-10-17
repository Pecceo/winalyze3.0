// File: src/modules/team/statistics/components/SegmentedToggle.tsx
// Descrizione: Toggle a pill segmentate, generico sul tipo del valore.
// Responsabilità: UI selezione + accessibilità; usato da FiltersToggle e dal toggle heatmap.
// Utilizzo: <SegmentedToggle value={v} onChange={set} options={[{value,label}]} />

import React from 'react';

import { FilterChips } from '@/shared/ui/FilterChips';

export type SegmentedOption<T extends string> = { value: T; label: string };

export function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
  testID = 'team.statistics.segmented',
  chipTestID = (option) => `${testID}.chip.${option}`,
}: {
  value: T;
  onChange: (next: T) => void;
  options: SegmentedOption<T>[];
  testID?: string;
  chipTestID?: (value: T) => string;
}) {
  return (
    <FilterChips
      value={value}
      onChange={onChange}
      options={options}
      testID={testID}
      chipTestID={chipTestID}
    />
  );
}
