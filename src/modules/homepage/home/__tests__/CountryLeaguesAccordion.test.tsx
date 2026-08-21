import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { setLocale } from '@/core/i18n';
import { baseTheme } from '@/core/theme/theme';

import { CountryLeaguesAccordion } from '../components/CountryLeaguesAccordion';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const leagues = [
  {
    id: '1',
    name: 'Serie A',
    country: 'Italy',
    country_id: 11,
    country_code: 'IT',
    logo: 'https://cdn.example.com/serie-a.png',
    flag: 'https://cdn.example.com/it.png',
    current_season: '2025/26',
  },
  {
    id: '2',
    name: 'Serie B',
    country: 'Italy',
    country_id: 11,
    country_code: 'IT',
    logo: 'https://cdn.example.com/serie-b.png',
    flag: 'https://cdn.example.com/it.png',
  },
];

const leaguesWithHiddenEurope = [
  ...leagues,
  {
    id: '1371',
    name: 'UEFA Europa League Play-offs',
    country: 'Europe',
    country_code: 'EU',
    logo: 'https://cdn.example.com/europa.png',
    flag: 'https://cdn.example.com/eu.png',
  },
];

describe('CountryLeaguesAccordion', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  beforeEach(() => {
    mockPush.mockReset();
    setLocale('it');
  });

  it('renders collapsed by default and toggles a country', () => {
    const { queryByTestId, getByTestId, getByText, queryByText } = renderWithTheme(
      <CountryLeaguesAccordion
        leagues={leagues}
        favoriteLeagueIds={[]}
        onToggleFavorite={jest.fn()}
      />,
    );

    expect(getByText('Italia')).toBeTruthy();
    expect(queryByTestId('country-league-row-1')).toBeNull();

    fireEvent.press(getByTestId('country-header-id-11'));

    expect(getByTestId('country-league-row-1')).toBeTruthy();
    expect(getByTestId('country-league-row-2')).toBeTruthy();
    expect(queryByText('2025/26')).toBeNull();
  });

  it('toggles favorite from star and navigates only on row press', () => {
    const onToggleFavorite = jest.fn();
    const { getByTestId } = renderWithTheme(
      <CountryLeaguesAccordion
        leagues={leagues}
        favoriteLeagueIds={[]}
        onToggleFavorite={onToggleFavorite}
      />,
    );

    fireEvent.press(getByTestId('country-header-id-11'));
    fireEvent.press(getByTestId('favorite-toggle-1'));

    expect(onToggleFavorite).toHaveBeenCalledWith('1');
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.press(getByTestId('country-league-row-1'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/league/[id]/matchday',
      params: { id: '1' },
    });
  });

  it('does not render the hidden league 1371 even if it is passed to the accordion', () => {
    const { queryByText } = renderWithTheme(
      <CountryLeaguesAccordion
        leagues={leaguesWithHiddenEurope}
        favoriteLeagueIds={[]}
        onToggleFavorite={jest.fn()}
      />,
    );

    expect(queryByText('Europa')).toBeNull();
    expect(queryByText('UEFA Europa League Play-offs')).toBeNull();
  });
});
