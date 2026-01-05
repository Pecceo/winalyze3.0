import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SearchBar } from '../components/SearchBar';

jest.mock('../lib/recents', () => ({
  loadRecents: jest.fn(async () => ['Milan', 'Inter', 'Roma']),
  addRecent: jest.fn(async () => undefined),
  clearRecents: jest.fn(async () => undefined),
}));

describe('SearchBar recent searches', () => {
  it('shows recent searches on focus when query empty and triggers onSearch on press', async () => {
    const onSearchChange = jest.fn();
    const onSearch = jest.fn();
    const onClear = jest.fn();
    const { getByTestId, findByText } = render(
      <SearchBar
        searchQuery=""
        onSearchChange={onSearchChange}
        onSearch={onSearch}
        searchResults={[]}
        searching={false}
        isSlow={false}
        onClear={onClear}
      />,
    );

    const input = getByTestId('home-search-input');
    fireEvent(input, 'focus');

    expect(await findByText('Milan')).toBeTruthy();

    fireEvent.press(await findByText('Inter'));

    expect(onSearchChange).toHaveBeenCalledWith('Inter');
    expect(onSearch).toHaveBeenCalledWith('Inter');
  });
});
