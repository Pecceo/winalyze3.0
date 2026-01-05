import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SearchBar } from '../components/SearchBar';

const noop = () => {};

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
        searching={false}
        onClear={noop}
      />,
    );

    const [inputEl] = screen.getAllByTestId('home-search-input');

    fireEvent.changeText(inputEl, 'bar');

    expect(onSearch).toHaveBeenCalledWith('bar');
  });
});
