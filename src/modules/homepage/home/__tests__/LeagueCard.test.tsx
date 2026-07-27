import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { LeagueCard } from '../components';

describe('HomeLeagueCard', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders correctly', () => {
    const { getByText } = renderWithTheme(<LeagueCard id="1" name="Serie A" size={140} />);

    expect(getByText('Serie A')).toBeTruthy();
  });

  it('renders the league logo directly without a white plate', () => {
    const { getByTestId } = renderWithTheme(
      <LeagueCard id="384" logoUrl="https://cdn.example/serie-a.png" name="Serie A" size={140} />,
    );

    const logo = getByTestId('home.league.384.logo');
    const parentStyle = StyleSheet.flatten(logo.parent?.props.style);
    const logoStyle = StyleSheet.flatten(logo.props.style);

    expect(parentStyle?.backgroundColor).not.toBe(baseTheme.colors.white);
    expect(logoStyle).toMatchObject({ height: 78.4, width: 78.4 });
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
