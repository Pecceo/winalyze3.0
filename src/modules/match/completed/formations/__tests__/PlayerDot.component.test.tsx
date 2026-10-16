import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { PlayerDot } from '../components/PlayerDot';

jest.mock('@/shared/components/EventIcon', () => {
  const ReactLocal = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  return {
    EventIcon: ({ typeId }: { typeId: number }) =>
      ReactLocal.createElement(Text, null, `icon-${typeId}`),
  };
});

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('PlayerDot', () => {
  it('calls onPress with anchor when coords are available', () => {
    const onPress = jest.fn();
    const { getByTestId } = renderWithTheme(
      <PlayerDot id={1} name="Player" team="home" onPress={onPress} />,
    );

    fireEvent.press(getByTestId('PlayerDot'), { nativeEvent: { pageX: 12, pageY: 34 } });

    expect(onPress).toHaveBeenCalledWith(1, { x: 12, y: 34 });
  });

  it('renders MVP star and overflow counter for extra event icons', () => {
    const { getByText, queryByText } = renderWithTheme(
      <PlayerDot
        id={1}
        name="Player"
        team="home"
        isMvp
        eventIcons={[
          { key: 'goal-1-primary', typeId: 14, minute: 10 },
          { key: 'card-2-primary', typeId: 19, minute: 15 },
          { key: 'assist-3-primary', typeId: 9001, minute: 20 },
        ]}
      />,
    );

    expect(getByText('★')).toBeTruthy();
    expect(getByText('+1')).toBeTruthy();
    // Only two icons are shown, the third is hidden behind the overflow counter.
    expect(getByText('icon-14')).toBeTruthy();
    expect(getByText('icon-19')).toBeTruthy();
    expect(queryByText('icon-9001')).toBeNull();
  });
});
