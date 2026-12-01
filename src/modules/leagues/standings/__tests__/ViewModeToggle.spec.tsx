import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { ViewModeToggle } from '../components/ViewModeToggle';
import { registerStandingsI18n } from '../i18n/register';

describe('ViewModeToggle', () => {
  beforeAll(() => {
    registerStandingsI18n();
  });

  it('renders the four views and calls onChange', () => {
    const onChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <ViewModeToggle view="general" onChange={onChange} splitsReady />
      </ThemeProvider>,
    );

    for (const view of ['general', 'home', 'away', 'form']) {
      const chip = getByTestId(`standings.viewMode.${view}`);
      expect(chip).toBeTruthy();
      expect(
        StyleSheet.flatten(chip.props.style).backgroundColor ?? baseTheme.colors.transparent,
      ).toBe(baseTheme.colors.transparent);
    }

    fireEvent.press(getByTestId('standings.viewMode.away'));
    expect(onChange).toHaveBeenCalledWith('away');
  });

  it('keeps views selectable so each can report its own availability state', () => {
    const onChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <ViewModeToggle view="general" onChange={onChange} splitsReady={false} />
      </ThemeProvider>,
    );

    fireEvent.press(getByTestId('standings.viewMode.home'));
    expect(onChange).toHaveBeenCalledWith('home');
    expect(getByTestId('standings.viewMode.home').props.accessibilityState?.disabled).toBe(false);
    fireEvent.press(getByTestId('standings.viewMode.form'));
    expect(onChange).toHaveBeenLastCalledWith('form');
    expect(getByTestId('standings.viewMode.form').props.accessibilityState?.disabled).toBe(false);
    fireEvent.press(getByTestId('standings.viewMode.general'));
    expect(onChange).toHaveBeenCalledWith('general');
  });
});
