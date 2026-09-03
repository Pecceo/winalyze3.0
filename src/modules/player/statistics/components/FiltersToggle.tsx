// File: src/modules/player/statistics/components/FiltersToggle.tsx
// Descrizione: Controllo segmentato del filtro partite (all/home/away) per la tab Statistiche giocatore.
// Responsabilità: Gestire la selezione del filtro con un segmented pill localizzato.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React from 'react';

import { PlayerFilterChips } from '@/modules/player/common/components/FilterChips';

import { ps } from '../i18n/register';
import type { Filter } from '../types';

const FILTERS: Array<{ key: Filter; label: string; i18nKey: string }> = [
  { key: 'all', label: 'Tutte', i18nKey: 'filters.all' },
  { key: 'home', label: 'Casa', i18nKey: 'filters.home' },
  { key: 'away', label: 'Trasferta', i18nKey: 'filters.away' },
];

export function FiltersToggle({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  return (
    <PlayerFilterChips
      value={value}
      onChange={onChange}
      options={FILTERS.map((filter) => ({
        value: filter.key,
        label: ps(filter.i18nKey, filter.label),
      }))}
      testID="player.statistics.filters"
      chipTestID={(filter) => `player.statistics.filter.${filter}`}
    />
  );
}
