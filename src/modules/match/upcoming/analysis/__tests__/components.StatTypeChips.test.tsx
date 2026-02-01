import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StatTypeChips } from '../components/StatTypeChips';
import type { StatType } from '../types';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('StatTypeChips', () => {
  it('renders options and updates selection', () => {
    const onChange = jest.fn();
    const options: StatType[] = ['Tiri Totali', 'Falli'];
    const { getByTestId, getByText } = renderWithTheme(
      <StatTypeChips value="Falli" options={options} onChange={onChange} />,
    );

    const selected = getByTestId('stat-type-Falli');
    expect(selected.props.accessibilityState).toEqual({ selected: true });
    expect(getByText('Falli')).toBeTruthy();

    fireEvent.press(getByTestId('stat-type-Tiri Totali'));
    expect(onChange).toHaveBeenCalledWith('Tiri Totali');
  });
});
