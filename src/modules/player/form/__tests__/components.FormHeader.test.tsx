import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { FormHeader } from '../components/FormHeader';

describe('FormHeader filters', () => {
  it('uses the shared horizontal chip pattern and preserves filter callbacks', () => {
    const onLimitChange = jest.fn();
    const onFilterChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <FormHeader
          matches={[]}
          teamId="1"
          limitCount={10}
          appearanceFilter="all"
          refreshing={false}
          onLimitChange={onLimitChange}
          onFilterChange={onFilterChange}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('player.form.limits.scroll')).toBeTruthy();
    expect(getByTestId('player.form.filters.scroll')).toBeTruthy();
    expect(getByTestId('player.form.limit.10').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    fireEvent.press(getByTestId('player.form.limit.all'));
    fireEvent.press(getByTestId('player.form.filter.starter'));
    expect(onLimitChange).toHaveBeenCalledWith('all');
    expect(onFilterChange).toHaveBeenCalledWith('starter');
  });

  it('keeps the existing refresh lock on the limit controls', () => {
    const onLimitChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <FormHeader
          matches={[]}
          teamId="1"
          limitCount={10}
          appearanceFilter="all"
          refreshing
          onLimitChange={onLimitChange}
          onFilterChange={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('player.form.limit.10').props.accessibilityState).toEqual({
      selected: true,
      disabled: true,
    });
    fireEvent.press(getByTestId('player.form.limit.all'));
    expect(onLimitChange).not.toHaveBeenCalled();
  });
});
