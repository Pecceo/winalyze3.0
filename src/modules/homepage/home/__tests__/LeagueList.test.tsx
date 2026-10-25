import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { setLocale } from '@/core/i18n';
import { baseTheme, buildAppTheme } from '@/core/theme/theme';

import { LeagueList } from '../components/LeagueList';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const leagues = [
  {
    id: '99',
    name: 'Zulu League',
    country: 'Italy',
    country_code: 'IT',
  },
  {
    id: '384',
    name: 'Serie A',
    country: 'Italy',
    country_code: 'IT',
    logo: 'https://cdn.example.com/serie-a.png',
    flag: 'https://cdn.example.com/it.png',
  },
  {
    id: '8',
    name: 'Premier League',
    country: 'England',
    country_code: 'GB',
    logo: 'https://cdn.example.com/premier-league.png',
  },
];

describe('LeagueList', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  beforeEach(() => {
    mockPush.mockReset();
    setLocale('it');
  });

  it('renders one direct list in the required order without country accordions', () => {
    const { getAllByTestId, queryByText } = renderWithTheme(
      <LeagueList leagues={leagues} favoriteLeagueIds={[]} onToggleFavorite={jest.fn()} />,
    );

    expect(getAllByTestId(/league-list-item-/).map((row) => row.props.testID)).toEqual([
      'league-list-item-8',
      'league-list-item-384',
      'league-list-item-99',
    ]);
    expect(queryByText('Top 5')).toBeNull();
    expect(queryByText('Altri campionati')).toBeNull();
  });

  it('navigates from the row and toggles favorites independently', () => {
    const onToggleFavorite = jest.fn();
    const { getByTestId } = renderWithTheme(
      <LeagueList
        leagues={leagues}
        favoriteLeagueIds={['384']}
        onToggleFavorite={onToggleFavorite}
      />,
    );

    fireEvent.press(getByTestId('favorite-toggle-384'));
    expect(onToggleFavorite).toHaveBeenCalledWith('384');
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.press(getByTestId('league-row-384'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/league', params: { id: '384' } });
    mockPush.mockClear();
    fireEvent.press(getByTestId('league-info-384'));
    expect(mockPush).toHaveBeenCalledWith('/league-info/384');
  });

  it('keeps original logos without generated white plates and retains list countries', () => {
    const { getByTestId } = renderWithTheme(
      <LeagueList leagues={leagues} favoriteLeagueIds={[]} onToggleFavorite={jest.fn()} />,
    );
    expect(
      StyleSheet.flatten(getByTestId('league-logo-slot-384').props.style).backgroundColor,
    ).toBeUndefined();
    expect(getByTestId('league-logo-384').props.source).toEqual({
      uri: 'https://cdn.example.com/serie-a.png',
    });
    expect(within(getByTestId('league-list-item-384')).getByText('Italia')).toBeTruthy();
  });

  it('supports every available logo in the dark list and leaves official images untinted', () => {
    const { getByTestId, queryByTestId, rerender } = renderWithTheme(
      <LeagueList leagues={leagues} favoriteLeagueIds={[]} onToggleFavorite={jest.fn()} />,
    );
    expect(getByTestId('league-logo-halo-8')).toBeTruthy();
    expect(getByTestId('league-logo-halo-384')).toBeTruthy();
    expect(queryByTestId('league-logo-halo-99')).toBeNull();
    expect(StyleSheet.flatten(getByTestId('league-logo-8').props.style).tintColor).toBeUndefined();
    expect(getByTestId('league-logo-8').props.source).toEqual({
      uri: 'https://cdn.example.com/premier-league.png',
    });
    // The global test setup replaces useAppTheme with a fixed dark theme.
    const themeModule = jest.requireMock<typeof import('@/core/theme')>('@/core/theme');
    const themeSpy = jest
      .spyOn(themeModule, 'useAppTheme')
      .mockReturnValue(buildAppTheme('light', 390));
    try {
      rerender(
        <ThemeProvider theme={buildAppTheme('light', 390)}>
          <LeagueList leagues={leagues} favoriteLeagueIds={[]} onToggleFavorite={jest.fn()} />
        </ThemeProvider>,
      );
      expect(queryByTestId('league-logo-halo-8')).toBeNull();
      expect(queryByTestId('league-logo-halo-384')).toBeNull();
    } finally {
      themeSpy.mockRestore();
    }
  });
});
