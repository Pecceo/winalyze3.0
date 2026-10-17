import { render } from '@testing-library/react-native';
import React from 'react';

import { PreMatchCompareScreen } from '../screens/PreMatchCompareScreen';

jest.mock('@/core/flags', () => ({
  ...jest.requireActual('@/core/flags'),
  isMatchPreMatchCompareEnabled: () => true,
  isMatchPreMatchClassicMarketsEnabled: () => false,
}));

jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: '1', isLoading: false }),
}));

describe('PreMatchCompareScreen first-matchday gate', () => {
  test('mostra il messaggio prima giornata quando round === 1', () => {
    const { getByText } = render(
      <PreMatchCompareScreen
        homeTeamId="10"
        awayTeamId="20"
        leagueId="100"
        homeTeam={{ name: 'Home', logo: '' }}
        awayTeam={{ name: 'Away', logo: '' }}
        fixtureId="999"
      />,
    );
    expect(getByText('Prima giornata di campionato')).toBeTruthy();
  });
});
