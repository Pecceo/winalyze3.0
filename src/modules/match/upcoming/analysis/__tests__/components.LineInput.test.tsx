import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LineInput } from '../components/LineInput';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('LineInput', () => {
  it('renders fixed .5 value and cursor selection at end', () => {
    const { getByTestId } = renderWithTheme(
      <LineInput value="12.5" onChange={jest.fn()} onAdjust={jest.fn()} />,
    );

    const input = getByTestId('line-input');
    expect(input.props.value).toBe('12.5');
    expect(input.props.selection).toEqual({ start: 4, end: 4 });
  });

  it('normalizes input and triggers increment/decrement', () => {
    const onChange = jest.fn();
    const onAdjust = jest.fn();
    const { getByTestId } = renderWithTheme(
      <LineInput value="" onChange={onChange} onAdjust={onAdjust} />,
    );

    const input = getByTestId('line-input');
    fireEvent.changeText(input, '12');
    expect(onChange).toHaveBeenCalledWith('12.5');
    fireEvent.changeText(input, '.5');
    expect(onChange).toHaveBeenCalledWith('0.5');

    fireEvent.press(getByTestId('line-adjust-decrement'));
    fireEvent.press(getByTestId('line-adjust-increment'));
    expect(onAdjust).toHaveBeenCalledWith(false);
    expect(onAdjust).toHaveBeenCalledWith(true);
  });
});
