import { render } from '@testing-library/react-native';
import React from 'react';

import { SearchResultsList } from '../components/SearchResultsList';
import type { SearchResult } from '../types';

describe('SearchResultsList snapshot', () => {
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

    const { getByText } = render(<SearchResultsList items={items} onPressItem={jest.fn()} />);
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
