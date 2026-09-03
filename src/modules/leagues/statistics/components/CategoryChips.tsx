// File: src/modules/leagues/statistics/components/CategoryChips.tsx
// Descrizione: Selettore orizzontale delle categorie statistiche (chip scrollabili).
// Responsabilità: UI di selezione categoria; nessuna logica dati.
// Utilizzo: <CategoryChips categories={...} active={field} onChange={setField} />

import React, { memo } from 'react';

import { FilterChips } from '@/shared/ui/FilterChips';

export type CategoryChipItem = {
  field: string;
  title: string;
};

export const CategoryChips = memo(function CategoryChips({
  categories,
  active,
  onChange,
}: {
  categories: CategoryChipItem[];
  active: string;
  onChange: (field: string) => void;
}) {
  return (
    <FilterChips
      value={active}
      onChange={onChange}
      options={categories.map((category) => ({
        value: category.field,
        label: category.title,
      }))}
      testID="league.statistics.chips"
      chipTestID={(field) => `league.statistics.chip.${field}`}
    />
  );
});

CategoryChips.displayName = 'CategoryChips';
