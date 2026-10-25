import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Searchbar } from 'react-native-paper';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));

import { baseTheme } from '@/core/theme/theme';

import { SearchBar } from '../components/SearchBar';

const noop = () => {};
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('../hooks/useHomeTokens', () => ({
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
}));

describe('Home/SearchBar', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  beforeEach(() => {
    mockPush.mockReset();
  });

  it('shows a single loading indicator inside the active search page', async () => {
    const screen = renderWithTheme(
      <SearchBar
        searchQuery="premier"
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[]}
        searchStatus="loading"
        searchErrorMessage={null}
        searching={true}
        onClear={noop}
      />,
    );
    fireEvent(screen.getAllByTestId('home-search-input')[0], 'focus');
    await screen.findByLabelText('Indietro');
    const bars = screen.UNSAFE_getAllByType(Searchbar);
    expect(bars.every((bar) => bar.props.loading === false)).toBe(true);
    const adornments = bars
      .map((bar) => bar.props.right({ style: {}, testID: 'test' }))
      .filter(Boolean);
    expect(adornments).toHaveLength(1);
    expect(adornments[0].props.testID).toBe('home-search-loading');
  });

  it('reopens the search page after returning home even when the input retains focus', async () => {
    const screen = renderWithTheme(
      <SearchBar
        searchQuery="milan"
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[]}
        searchStatus="empty"
        searchErrorMessage={null}
        searching={false}
        onClear={noop}
      />,
    );
    fireEvent(screen.getAllByTestId('home-search-input')[0], 'focus');
    fireEvent.press(await screen.findByLabelText('Indietro'));
    expect(screen.queryByLabelText('Indietro')).toBeNull();
    fireEvent(screen.getAllByTestId('home-search-input')[0], 'pressIn');
    expect(await screen.findByLabelText('Indietro')).toBeTruthy();
  });

  it('filters categories and restores all results without submitting another search', async () => {
    const onSearch = jest.fn();
    const screen = renderWithTheme(
      <SearchBar
        searchQuery="milan"
        onSearchChange={noop}
        onSearch={onSearch}
        searchResults={[
          { id: '1', name: 'League', type: 'league' },
          { id: '2', name: 'Team', type: 'team' },
          { id: '3', name: 'Player', type: 'player' },
        ]}
        searchStatus="success"
        searchErrorMessage={null}
        searching={false}
        onClear={noop}
      />,
    );
    fireEvent(screen.getAllByTestId('home-search-input')[0], 'focus');
    fireEvent.press(await screen.findByText('Giocatori'));
    expect(screen.queryByTestId('home.searchResult.league.1')).toBeNull();
    expect(screen.queryByTestId('home.searchResult.team.2')).toBeNull();
    expect(screen.getByTestId('home.searchResult.player.3')).toBeTruthy();
    fireEvent.press(screen.getByText('Campionati'));
    expect(screen.getByTestId('home.searchResult.league.1')).toBeTruthy();
    fireEvent.press(screen.getByText('Squadre'));
    expect(screen.getByTestId('home.searchResult.team.2')).toBeTruthy();
    fireEvent.press(screen.getByText('Tutti'));
    expect(screen.getByTestId('home.searchResult.player.3')).toBeTruthy();
    expect(screen.getByTestId('home.searchResult.league.1')).toBeTruthy();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('renders and triggers search on >=3 chars', () => {
    const onSearch = jest.fn();

    const screen = renderWithTheme(
      <SearchBar
        searchQuery=""
        onSearchChange={noop}
        onSearch={onSearch}
        searchResults={[]}
        searchStatus="idle"
        searchErrorMessage={null}
        searching={false}
        onClear={noop}
      />,
    );

    const [inputEl] = screen.getAllByTestId('home-search-input');

    fireEvent.changeText(inputEl, 'bar');

    expect(onSearch).toHaveBeenCalledWith('bar');
  });

  it('uses the updated placeholder copy', () => {
    const { getAllByLabelText, getByPlaceholderText } = renderWithTheme(
      <SearchBar
        searchQuery=""
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[]}
        searchStatus="idle"
        searchErrorMessage={null}
        searching={false}
        onClear={noop}
      />,
    );

    expect(getByPlaceholderText('Cerca campionati, squadre, giocatori…')).toBeTruthy();
    expect(getAllByLabelText('Cerca campionati, squadre e giocatori')).not.toHaveLength(0);
  });

  it('renders the error state overlay when a search fails', async () => {
    const { getAllByTestId, findByText } = renderWithTheme(
      <SearchBar
        searchQuery="milan"
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[]}
        searchStatus="error"
        searchErrorMessage="Search unavailable"
        searching={false}
        onClear={noop}
      />,
    );

    fireEvent(getAllByTestId('home-search-input')[0], 'focus');

    expect(await findByText('Search unavailable')).toBeTruthy();
  });

  it('opens league search results through the canonical league route', async () => {
    const { findByTestId, getAllByTestId } = renderWithTheme(
      <SearchBar
        searchQuery="premier"
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[{ id: '8', name: 'Premier League', type: 'league' }]}
        searchStatus="success"
        searchErrorMessage={null}
        searching={false}
        onClear={noop}
      />,
    );

    fireEvent(getAllByTestId('home-search-input')[0], 'focus');
    fireEvent.press(await findByTestId('home.searchResult.league.8'));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/league', params: { id: '8' } });
  });

  it('keeps local leagues actionable alongside the remote failure message', async () => {
    const { findByText, findByTestId, getAllByTestId } = renderWithTheme(
      <SearchBar
        searchQuery="premier"
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[{ id: '8', name: 'Premier League', type: 'league' }]}
        searchStatus="error"
        searchErrorMessage="Remote search unavailable"
        searching={false}
        onClear={noop}
      />,
    );
    fireEvent(getAllByTestId('home-search-input')[0], 'focus');
    expect(await findByText('Remote search unavailable')).toBeTruthy();
    fireEvent.press(await findByTestId('home.searchResult.league.8'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/league', params: { id: '8' } });
  });

  it.each([
    ['team', '/team/8'],
    ['player', '/player/8'],
  ] as const)('preserves navigation for %s results', async (type, route) => {
    const { findByTestId, getAllByTestId } = renderWithTheme(
      <SearchBar
        searchQuery="query"
        onSearchChange={noop}
        onSearch={noop}
        searchResults={[{ id: '8', name: 'Result', type }]}
        searchStatus="success"
        searchErrorMessage={null}
        searching={false}
        onClear={noop}
      />,
    );
    fireEvent(getAllByTestId('home-search-input')[0], 'focus');
    fireEvent.press(await findByTestId(`home.searchResult.${type}.8`));
    expect(mockPush).toHaveBeenCalledWith(route);
  });
});
