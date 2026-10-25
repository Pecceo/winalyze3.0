import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));

import { baseTheme } from '@/core/theme/theme';

import { SearchBar } from '../components/SearchBar';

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

jest.mock('../lib/recents', () => ({
  loadRecents: jest.fn(async () => ['Milan', 'Inter', 'Roma']),
  addRecent: jest.fn(async () => undefined),
  clearRecents: jest.fn(async () => undefined),
}));

describe('SearchBar recent searches', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('shows recent searches on focus when query empty and triggers onSearch on press', async () => {
    const onSearchChange = jest.fn();
    const onSearch = jest.fn();
    const onClear = jest.fn();
    const { getAllByTestId, findByText } = renderWithTheme(
      <SearchBar
        searchQuery=""
        onSearchChange={onSearchChange}
        onSearch={onSearch}
        searchResults={[]}
        searchStatus="idle"
        searchErrorMessage={null}
        searching={false}
        isSlow={false}
        onClear={onClear}
      />,
    );

    const [input] = getAllByTestId('home-search-input');
    fireEvent(input, 'focus');

    expect(await findByText('Milan')).toBeTruthy();

    fireEvent.press(await findByText('Inter'));

    expect(onSearchChange).toHaveBeenCalledWith('Inter');
    expect(onSearch).toHaveBeenCalledWith('Inter');
  });
});
