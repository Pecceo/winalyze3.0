import { render } from '@testing-library/react-native';
import React from 'react';

import { StatsTable } from '../components/StatsTable';
import type { PlayerStatsRow } from '../types';

const baseRow = {
  player_id: '1',
  shots_total_avg: 3,
  accurate_passes_percentage_avg: 75.5,
} as unknown as PlayerStatsRow;

describe('StatsTable', () => {
  it('renders values and formats percent', () => {
    const { getAllByText } = render(
      <StatsTable row={baseRow} suffix="_avg" isGoalkeeper={false} />,
    );
    // Con toLocaleString, in molte localizzazioni la virgola è il separatore decimale
    const matches = getAllByText(/75[.,]5%/);
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('adds saves for goalkeepers', () => {
    const row = { ...baseRow, saves_avg: 4 } as PlayerStatsRow;
    const { getByText } = render(<StatsTable row={row} suffix="_avg" isGoalkeeper />);
    expect(getByText('Parate')).toBeTruthy();
  });
});
