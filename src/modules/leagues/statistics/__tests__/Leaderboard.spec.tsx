// File: src/modules/leagues/statistics/__tests__/Leaderboard.spec.tsx
// Descrizione: Test podio + righe con barre + chips categoria.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { CategoryChips } from '../components/CategoryChips';
import { Leaderboard, type LeaderboardItem } from '../components/Leaderboard';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

const item = (id: string, value: number, label = `P${id}`): LeaderboardItem => ({
  id,
  label,
  subLabel: 'Team X',
  imageUri: `https://img/${id}.png`,
  value,
});

const items = [
  item('1', 9, 'Cissé'),
  item('2', 7, 'Høgh'),
  item('3', 6, 'Fofana'),
  item('4', 5, 'Kitolano'),
  item('5', 3, 'Nordli'),
];

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('Leaderboard', () => {
  it('renders podium top3 and ranked rows from 4th, handles presses', () => {
    const onItemPress = jest.fn();
    const { getByTestId, getByText } = renderWithTheme(
      <Leaderboard items={items} format={(v) => String(v)} onItemPress={onItemPress} />,
    );

    expect(getByTestId('league.statistics.podium.1')).toBeTruthy();
    expect(getByTestId('league.statistics.podium.2')).toBeTruthy();
    expect(getByTestId('league.statistics.podium.3')).toBeTruthy();
    expect(getByText('Cissé')).toBeTruthy();
    // righe dal 4° in poi
    expect(getByText('4')).toBeTruthy();
    expect(getByText('Kitolano')).toBeTruthy();

    fireEvent.press(getByTestId('league.statistics.podium.1'));
    expect(onItemPress).toHaveBeenCalledWith('1');
    fireEvent.press(getByTestId('league.statistics.row.4'));
    expect(onItemPress).toHaveBeenCalledWith('4');
  });

  it('keeps equal podium columns and renders the centered value', () => {
    const { getByTestId } = renderWithTheme(
      <Leaderboard items={items} format={(v) => `${v} gol`} onItemPress={jest.fn()} />,
    );

    const spotStyle = StyleSheet.flatten(getByTestId('league.statistics.podium.1').props.style);
    const content = getByTestId('league.statistics.podium.1.content');
    const value = getByTestId('league.statistics.podium.1.value');

    expect(spotStyle).toEqual(expect.objectContaining({ flex: 1, flexBasis: 0, minWidth: 0 }));
    expect(StyleSheet.flatten(content.props.style).width).toBe('100%');
    expect(value.props.children).toBe('9 gol');
  });

  it('keeps podium logos inset from their medal circles', () => {
    const { getByTestId } = renderWithTheme(
      <Leaderboard items={items} format={String} onItemPress={jest.fn()} />,
    );

    expect(
      StyleSheet.flatten(getByTestId('league.statistics.podium.1.image').props.style),
    ).toMatchObject({ height: 54, width: 54 });
    expect(
      StyleSheet.flatten(getByTestId('league.statistics.podium.2.image').props.style),
    ).toMatchObject({ height: 42, width: 42 });
  });

  it('renders skeleton while loading and empty/failed states', () => {
    const { getAllByLabelText, rerender, getByText, getByTestId } = renderWithTheme(
      <Leaderboard items={[]} format={String} onItemPress={jest.fn()} loading />,
    );
    expect(getAllByLabelText('Caricamento riga giocatore').length).toBeGreaterThan(0);

    rerender(
      <ThemeProvider theme={baseTheme}>
        <Leaderboard
          items={[]}
          format={String}
          onItemPress={jest.fn()}
          emptyTitle="Statistiche in arrivo"
          emptySubtitle="Servono più presenze"
        />
      </ThemeProvider>,
    );
    expect(getByText('Statistiche in arrivo')).toBeTruthy();
    expect(getByText('Servono più presenze')).toBeTruthy();

    const onRetry = jest.fn();
    rerender(
      <ThemeProvider theme={baseTheme}>
        <Leaderboard items={[]} format={String} onItemPress={jest.fn()} failed onRetry={onRetry} />
      </ThemeProvider>,
    );
    fireEvent.press(getByTestId('retry-category'));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('CategoryChips', () => {
  it('renders chips and emits change', () => {
    const onChange = jest.fn();
    const { getByTestId } = renderWithTheme(
      <CategoryChips
        categories={[
          { field: 'total_goals', title: 'Gol' },
          { field: 'total_assists', title: 'Assist' },
        ]}
        active="total_goals"
        onChange={onChange}
      />,
    );
    expect(getByTestId('league.statistics.chip.total_goals')).toBeTruthy();
    fireEvent.press(getByTestId('league.statistics.chip.total_assists'));
    expect(onChange).toHaveBeenCalledWith('total_assists');
  });
});
