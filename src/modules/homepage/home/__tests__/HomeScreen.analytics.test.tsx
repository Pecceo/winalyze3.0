import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import * as analytics from '@/src/core/analytics';

import { HomeScreen } from '../screens/HomeScreen';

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
  useHomeLeagues: () => ({
    leagues: [{ id: '1', name: 'L1', country: 'It' }],
    loading: false,
    error: null,
    refresh: jest.fn(),
  }),
  useHomeLeagueFavorites: () => ({
    hydrated: true,
    favoriteLeagueIds: [],
    favoriteLeagues: [],
    isFavorite: jest.fn(() => false),
    toggleFavorite: jest.fn(),
  }),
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
  HomeBackground: () => null,
  SearchBar: () => null,
  SectionTitle: () => null,
  LoadingState: () => null,
  LeagueCarousel: () => null,
  LeagueList: () => null,
}));

describe('HomeScreen analytics', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it("tracks 'Homepage.Home.Opened' on mount", () => {
    const spy = jest.spyOn(analytics, 'track').mockImplementation(jest.fn());

    renderWithTheme(<HomeScreen />);

    expect(spy).toHaveBeenCalledWith('Homepage.Home.Opened');
  });
});
