import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { HomeScreen } from '../screens/HomeScreen';

const mockUseHomeLeagues = jest.fn();
const mockUseHomeLeagueFavorites = jest.fn();
const mockLeagueCarousel = jest.fn();
const mockCountryAccordion = jest.fn();

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  return {
    ...actual,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

jest.mock('../hooks', () => ({
  __esModule: true,
  useHomeTokens: () => {
    const { baseTheme: mockBaseTheme } = jest.requireActual('@/core/theme/theme');
    return {
      theme: mockBaseTheme,
      isTablet: false,
      layout: {
        pagePadding: 16,
        sectionGap: 16,
        headerGap: 16,
        cardSize: 140,
        cardSpacing: 12,
        snapInterval: 152,
        searchHeight: 56,
        searchIconSize: 18,
        newsAvatar: 40,
        searchResultsMaxHeight: 320,
        searchResultImage: 44,
      },
    };
  },
  useHomeLeagues: () => mockUseHomeLeagues(),
  useHomeLeagueFavorites: () => mockUseHomeLeagueFavorites(),
  useHomeSearch: () => ({
    searchQuery: '',
    setSearchQuery: jest.fn(),
    searchResults: [],
    searchStatus: 'idle',
    searchErrorMessage: null,
    searching: false,
    isSlow: false,
    performSearch: jest.fn(),
    clearSearch: jest.fn(),
  }),
}));

jest.mock('../components', () => ({
  __esModule: true,
  HomeHeader: () => null,
  SearchBar: () => null,
  SectionTitle: () => null,
  LoadingState: () => null,
  LeagueCarousel: (props: unknown) => {
    mockLeagueCarousel(props);
    return null;
  },
  CountryLeaguesAccordion: (props: unknown) => {
    mockCountryAccordion(props);
    return null;
  },
}));

describe('HomeScreen favorites flow', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseHomeLeagues.mockReturnValue({
      leagues: [{ id: '1', name: 'Serie A', country: 'Italy' }],
      loading: false,
      error: null,
      refresh: jest.fn(),
    });
    mockUseHomeLeagueFavorites.mockReturnValue({
      hydrated: true,
      favoriteLeagueIds: [],
      favoriteLeagues: [],
      isFavorite: jest.fn(() => false),
      toggleFavorite: jest.fn(),
    });
  });

  it('shows empty favorite text when no favorite league exists', () => {
    const { getByText } = renderWithTheme(<HomeScreen />);

    expect(getByText('Non hai ancora campionati preferiti')).toBeTruthy();
    expect(mockLeagueCarousel).not.toHaveBeenCalled();
    expect(mockCountryAccordion).toHaveBeenCalled();
  });

  it('renders favorite carousel when favorites are available', () => {
    const favoriteLeagues = [
      { id: '10', name: 'Bundesliga', country: 'Germany' },
      { id: '11', name: 'Premier League', country: 'England' },
    ];
    mockUseHomeLeagueFavorites.mockReturnValue({
      hydrated: true,
      favoriteLeagueIds: ['10', '11'],
      favoriteLeagues,
      isFavorite: jest.fn(() => true),
      toggleFavorite: jest.fn(),
    });

    renderWithTheme(<HomeScreen />);
    expect(mockLeagueCarousel.mock.calls[0][0]).toEqual(
      expect.objectContaining({ leagues: favoriteLeagues }),
    );
  });

  it('renders empty state only when leagues are truly empty', () => {
    mockUseHomeLeagues.mockReturnValue({
      leagues: [],
      loading: false,
      error: null,
      refresh: jest.fn(),
    });

    const { getByText, queryByTestId } = renderWithTheme(<HomeScreen />);

    expect(getByText('Nessun campionato disponibile')).toBeTruthy();
    expect(queryByTestId('home-error-view')).toBeNull();
  });

  it('renders error state instead of empty state on technical failure', () => {
    mockUseHomeLeagues.mockReturnValue({
      leagues: [],
      loading: false,
      error: new Error('Boom'),
      refresh: jest.fn(),
    });

    const { getByTestId, queryByText } = renderWithTheme(<HomeScreen />);

    expect(getByTestId('home-error-view')).toBeTruthy();
    expect(queryByText('Nessun campionato disponibile')).toBeNull();
  });
});
