import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { ViewModeToggle } from '../components/ViewModeToggle';
import { registerStandingsI18n } from '../i18n/register';

describe('ViewModeToggle', () => {
  beforeAll(() => {
    registerStandingsI18n();
  });

  it('calls onChange with selected mode', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <ViewModeToggle mode="compact" onChange={onChange} />
      </ThemeProvider>,
    );

    const fullButton = getByText(/COMPLETA/i);
    fireEvent.press(fullButton);

    expect(onChange).toHaveBeenCalledWith('full');
  });
});
