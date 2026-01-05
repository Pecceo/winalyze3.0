import React from 'react';

import { StatsCards, type StatCard } from './StatsCards';

export const meta = { title: 'Player/Synopsis/StatsCards' };

const sample: StatCard[] = [
  { key: 'matches', label: 'Partite', value: '12' },
  { key: 'minutes', label: 'Minuti', value: '67' },
  { key: 'rating', label: 'Rating', value: '6,85' },
  { key: 'goals', label: 'Gol', value: '3' },
  { key: 'assists', label: 'Assist', value: '2' },
  { key: 'cards', label: 'Cartellini', value: '4/0' },
];

export const Filled = () => <StatsCards cards={sample} />;
export const Empty = () => <StatsCards cards={[]} />;
