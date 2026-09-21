import { render } from '@testing-library/react-native';
import React from 'react';

import { PreMatchAnalysisScreen } from '../screen/PreMatchAnalysisScreen';

jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: '1', isLoading: false }),
}));

const team = { id: '10', name: 'Home', logo: '' };

describe('PreMatchAnalysisScreen first-matchday gate', () => {
  test('mostra il messaggio prima giornata quando round === 1', () => {
    const { getByText } = render(
      <PreMatchAnalysisScreen
        homeTeam={team}
        awayTeam={{ id: '20', name: 'Away', logo: '' }}
        leagueId="100"
        seasonId={2025}
        fixtureId="999"
      />,
    );
    expect(getByText('Prima giornata di campionato')).toBeTruthy();
  });
});
