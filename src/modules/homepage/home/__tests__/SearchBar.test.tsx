import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SearchBar } from '../components/SearchBar';

const noop = () => {};

describe('Home/SearchBar', () => {
  it('renders and triggers search on >=3 chars', () => {
    const onSearch = jest.fn();

    const screen = render(
      <SearchBar
        searchQuery=""
        onSearchChange={noop}
        onSearch={onSearch}
        searchResults={[]}
        searching={false}
        onClear={noop}
      />,
    );

    const inputEl = screen.getByTestId('home-search-input');

    fireEvent.changeText(inputEl, 'bar');

    expect(onSearch).toHaveBeenCalledWith('bar');
  });
});
