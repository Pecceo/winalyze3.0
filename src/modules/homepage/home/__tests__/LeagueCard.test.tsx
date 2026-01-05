import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LeagueCard } from '../components';

describe('HomeLeagueCard', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders correctly', () => {
    const { getByText } = renderWithTheme(<LeagueCard id="1" name="Serie A" size={140} />);

    expect(getByText('Serie A')).toBeTruthy();
  });

  it('matches snapshot', () => {
    const { getByText } = renderWithTheme(
      <LeagueCard id="99" name="Premier League" size={140} />,
    );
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
