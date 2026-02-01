import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LocationToggle } from '../components/LocationToggle';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('LocationToggle', () => {
  it('marks the selected option and changes on press', () => {
    const onChange = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <LocationToggle value="Casa/Trasferta" onChange={onChange} />,
    );

    const homeAway = getByLabelText('Casa/Trasferta');
    const all = getByLabelText('Tutte');

    expect(homeAway.props.accessibilityState).toEqual({ selected: true });
    expect(all.props.accessibilityState).toEqual({ selected: false });

    fireEvent.press(all);
    expect(onChange).toHaveBeenCalledWith('Tutte');
  });
});
