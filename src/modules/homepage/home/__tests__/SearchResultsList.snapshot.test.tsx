import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SearchResultsList } from '../components/SearchResultsList';
import type { SearchResult } from '../types';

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
      { id: 'r1', name: 'Ref One', type: 'referee', image: '' } as SearchResult,
    ];

    const { getByText } = renderWithTheme(
      <SearchResultsList items={items} onPressItem={jest.fn()} />,
    );
    const labels = [
      getByText('Team One').props?.children,
      getByText('Player One').props?.children,
      getByText('Ref One').props?.children,
    ];
    expect(labels).toMatchInlineSnapshot(`
[
  "Team One",
  "Player One",
  "Ref One",
]
`);
  });
});
