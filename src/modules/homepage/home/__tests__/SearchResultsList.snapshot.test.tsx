import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SearchResultsList } from '../components/SearchResultsList';
import type { SearchResult } from '../types';

jest.mock('../i18n/register', () => ({
  hh: (_key: string, fallback?: string) => fallback ?? _key,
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

describe('SearchResultsList snapshot', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('matches snapshot with mixed items', () => {
    const items: SearchResult[] = [
      { id: 't1', name: 'Team One', type: 'team', image: 'http://img' } as SearchResult,
      {
        id: 'p1',
        name: 'Player One',
        type: 'player',
        teamName: 'Team One',
        image: undefined,
      } as SearchResult,
      { id: 'l1', name: 'League One', type: 'league', countryName: 'Italy' } as SearchResult,
    ];

    const { getByText, getAllByText } = renderWithTheme(
      <SearchResultsList items={items} onPressItem={jest.fn()} />,
    );
    const labels = [
      getAllByText('Team One')[0].props?.children,
      getByText('Player One').props?.children,
      getByText('League One').props?.children,
      getByText('Italia').props?.children,
    ];
    expect(labels).toMatchInlineSnapshot(`
[
  "Team One",
  "Player One",
  "League One",
  "Italia",
]
`);
  });

  it('returns the pressed search result from a memoized row', () => {
    const item = {
      id: 't1',
      name: 'Team One',
      type: 'team',
      image: 'http://img',
    } as SearchResult;
    const onPressItem = jest.fn();
    const { getByTestId } = renderWithTheme(
      <SearchResultsList items={[item]} onPressItem={onPressItem} />,
    );

    fireEvent.press(getByTestId('home.searchResult.team.t1'));

    expect(onPressItem).toHaveBeenCalledWith(item);
  });
});
