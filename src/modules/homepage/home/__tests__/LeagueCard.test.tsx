import { render } from '@testing-library/react-native';
import React from 'react';

import { HomeLeagueCard } from '../components';

describe('HomeLeagueCard', () => {
  it('renders correctly', () => {
    const { getByText } = render(<HomeLeagueCard id="1" name="Serie A" country="Italy" />);

    expect(getByText('Serie A')).toBeTruthy();
  });

  it('matches snapshot', () => {
    const { getByText } = render(
      <HomeLeagueCard id="99" name="Premier League" country="England" />,
    );
    const snapshot = {
      country: getByText('Inghilterra').props?.children,
      name: getByText('Premier League').props?.children,
    };
    expect(snapshot).toMatchInlineSnapshot(`
{
  "country": "Inghilterra",
  "name": "Premier League",
}
`);
  });
});
