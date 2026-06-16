import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StatsTable } from '../components/StatsTable';
import type { PlayerStatsRow } from '../types';

const baseRow = {
  player_id: '1',
  shots_total_avg: 3,
  accurate_passes_percentage_avg: 75.5,
} as unknown as PlayerStatsRow;

describe('StatsTable', () => {
  it('renders values and formats percent', () => {
    const { getAllByText, getByLabelText } = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={baseRow} suffix="_avg" isGoalkeeper={false} />
      </ThemeProvider>,
    );
    fireEvent.press(getByLabelText('Passaggi'));
    // Con toLocaleString, in molte localizzazioni la virgola è il separatore decimale
    const matches = getAllByText(/75[.,]5%/);
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('adds saves for goalkeepers', () => {
    const row = { ...baseRow, saves_avg: 4 } as PlayerStatsRow;
    const { getByLabelText, getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper />
      </ThemeProvider>,
    );
    fireEvent.press(getByLabelText('Portiere'));
    expect(getByText('Parate')).toBeTruthy();
  });

  it('places fouls in discipline instead of offense', () => {
    const row = { ...baseRow, fouls_avg: 2, fouls_drawn_avg: 3 } as PlayerStatsRow;
    const { getByLabelText, getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper={false} />
      </ThemeProvider>,
    );

    fireEvent.press(getByLabelText('Disciplina'));
    expect(getByText('Falli')).toBeTruthy();
    expect(getByText('Falli subiti')).toBeTruthy();
  });

  it('formats event counters without decimals', () => {
    const row = {
      ...baseRow,
      captain_avg: 1,
      substitutions_avg: 1.5,
      injuries_avg: 0.4,
      yellow_cards_avg: 1.2,
      second_yellow_cards_avg: 0,
      red_cards_avg: 0.25,
    } as PlayerStatsRow;
    const { getByLabelText, getByText, queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper={false} />
      </ThemeProvider>,
    );

    fireEvent.press(getByLabelText('Rendimento'));
    fireEvent.press(getByLabelText('Disciplina'));

    expect(getByText('Capitano')).toBeTruthy();
    expect(getByText('Sostituzioni')).toBeTruthy();
    expect(getByText('Infortuni')).toBeTruthy();
    expect(getByText('Cartellini gialli')).toBeTruthy();
    expect(getByText('Secondi gialli')).toBeTruthy();
    expect(getByText('Cartellini rossi')).toBeTruthy();
    expect(queryByText(/1[.,]5/)).toBeNull();
    expect(queryByText(/1[.,]2/)).toBeNull();
    expect(queryByText(/0[.,]25/)).toBeNull();
  });
});
