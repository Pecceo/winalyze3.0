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

  it('keeps newly available goalkeeper sections closed until they are opened', () => {
    const row = { ...baseRow, saves_avg: 4 } as PlayerStatsRow;
    const view = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper={false} />
      </ThemeProvider>,
    );

    view.rerender(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper />
      </ThemeProvider>,
    );

    expect(view.queryByText('Parate')).toBeNull();
    fireEvent.press(view.getByLabelText('Portiere'));
    expect(view.getByText('Parate')).toBeTruthy();
  });

  it('shows conceded goals and clean sheets only to goalkeepers while keeping other defense metrics', () => {
    const row = {
      ...baseRow,
      interceptions_avg: 3,
      goals_conceded_avg: 1.2,
      cleansheets_avg: 0.4,
    } as PlayerStatsRow;
    const nonGoalkeeper = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper={false} />
      </ThemeProvider>,
    );
    fireEvent.press(nonGoalkeeper.getByLabelText('Difesa'));
    expect(nonGoalkeeper.getByText('Intercetti')).toBeTruthy();
    expect(nonGoalkeeper.queryByText('Gol subiti')).toBeNull();
    expect(nonGoalkeeper.queryByText('Porta inviolata')).toBeNull();

    nonGoalkeeper.unmount();
    const goalkeeper = render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable row={row} suffix="_avg" isGoalkeeper />
      </ThemeProvider>,
    );
    fireEvent.press(goalkeeper.getByLabelText('Difesa'));
    expect(goalkeeper.getByText('Intercetti')).toBeTruthy();
    expect(goalkeeper.getByText('Gol subiti')).toBeTruthy();
    expect(goalkeeper.getByText('Porta inviolata')).toBeTruthy();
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
