import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SubstitutionsFilter } from '../components/SubstitutionsFilter';

type RippleProps = React.PropsWithChildren<{
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: string;
  style?: unknown;
}>;

jest.mock('react-native-paper', () => {
  const ReactLocal = jest.requireActual('react');
  const { Pressable: PressableLocal } = jest.requireActual('react-native');
  return {
    TouchableRipple: ({
      children,
      onPress,
      accessibilityLabel,
      accessibilityRole,
      style,
    }: RippleProps) =>
      ReactLocal.createElement(
        PressableLocal,
        { accessibilityLabel, accessibilityRole, onPress, style },
        children,
      ),
  };
});

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('SubstitutionsFilter', () => {
  it('fires onChange for home, away and all', () => {
    const onChange = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <SubstitutionsFilter
        value="home"
        onChange={onChange}
        homeLogo="home.png"
        awayLogo="away.png"
      />,
    );

    fireEvent.press(getByLabelText('Casa'));
    fireEvent.press(getByLabelText('Trasferta'));
    fireEvent.press(getByLabelText('Tutte'));

    expect(onChange).toHaveBeenNthCalledWith(1, 'home');
    expect(onChange).toHaveBeenNthCalledWith(2, 'away');
    expect(onChange).toHaveBeenNthCalledWith(3, 'all');
  });

  it('hides the all filter when showAll is false', () => {
    const { queryByLabelText } = renderWithTheme(
      <SubstitutionsFilter value="home" onChange={jest.fn()} showAll={false} />,
    );

    expect(queryByLabelText('Tutte')).toBeNull();
  });
});
