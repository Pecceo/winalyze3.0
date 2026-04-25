import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SearchBar } from '../components/SearchBar';

const noop = () => {};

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
    const { getByPlaceholderText } = renderWithTheme(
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

    expect(getByPlaceholderText('Cerca squadre, giocatori o arbitri')).toBeTruthy();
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
});
