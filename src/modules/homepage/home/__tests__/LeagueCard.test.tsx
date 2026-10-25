import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { LeagueCard } from '../components';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe('HomeLeagueCard', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders correctly', () => {
    const { getByText } = renderWithTheme(<LeagueCard id="1" name="Serie A" size={140} />);

    expect(getByText('Serie A')).toBeTruthy();
  });

  it('opens the concrete league matchday route', () => {
    const { getByTestId } = renderWithTheme(<LeagueCard id="384" name="Serie A" size={140} />);

    fireEvent.press(getByTestId('home.league.384'));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/league',
      params: { id: '384' },
    });
  });

  it('renders the original league logo in a transparent slot', () => {
    const { getByTestId } = renderWithTheme(
      <LeagueCard id="384" logoUrl="https://cdn.example/serie-a.png" name="Serie A" size={140} />,
    );

    const logo = getByTestId('home.league.384.logo');
    const slot = getByTestId('home.league.384.logoSlot');
    const parentStyle = StyleSheet.flatten(slot.props.style);
    const logoStyle = StyleSheet.flatten(logo.props.style);

    expect(parentStyle?.backgroundColor).toBeUndefined();
    expect(logoStyle?.height).toBeCloseTo(60.2);
    expect(logoStyle?.width).toBeCloseTo(60.2);
  });

  it('matches snapshot', () => {
    const { getByText } = renderWithTheme(<LeagueCard id="99" name="Premier League" size={140} />);
    const snapshot = {
      name: getByText('Premier League').props?.children,
    };
    expect(snapshot).toMatchInlineSnapshot(`
{
  "name": "Premier League",
}
`);
  });
});
