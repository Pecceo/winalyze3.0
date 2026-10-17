import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { FiltersToggle } from '../components/FiltersToggle';

describe('Player Statistics FiltersToggle', () => {
  it('uses the outlined horizontal chip pattern and preserves filter changes', () => {
    const onChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <FiltersToggle value="all" onChange={onChange} />
      </ThemeProvider>,
    );

    expect(getByTestId('player.statistics.filters.scroll')).toBeTruthy();
    expect(getByTestId('player.statistics.filter.all').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    fireEvent.press(getByTestId('player.statistics.filter.away'));
    expect(onChange).toHaveBeenCalledWith('away');
  });
});
