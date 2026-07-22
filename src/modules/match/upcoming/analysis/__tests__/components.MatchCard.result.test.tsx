import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchCard } from '../components/MatchCard';
import { registerMatchAnalysisI18n } from '../i18n/register';
import type { MatchData } from '../services/schemas';

const baseMatch = {
  id: 1,
  date: '2026-02-01',
  home_team_id: '10',
  away_team_id: '20',
  home_team: { id: 10, name: 'Home' },
  away_team: { id: 20, name: 'Away' },
  match_statistics: {},
} as unknown as MatchData;

describe('MatchCard 1X2 result badge', () => {
  beforeAll(() => registerMatchAnalysisI18n());

  test('mostra punteggio e badge V per vittoria in modalità 1X2', () => {
    const { getByText } = render(
      <MatchCard
        match={baseMatch}
        teamId="10"
        getValue={() => '2 - 1'}
        getNumericValue={() => 2}
        getTone={() => 'success'}
        maxValue={3}
        compactBar
      />,
    );
    expect(getByText('2 - 1')).toBeTruthy();
    expect(getByText('V')).toBeTruthy();
  });

  test('mostra badge P per pareggio', () => {
    const { getByText } = render(
      <MatchCard
        match={baseMatch}
        teamId="10"
        getValue={() => '1 - 1'}
        getNumericValue={() => 1}
        getTone={() => 'warning'}
        maxValue={3}
        compactBar
      />,
    );
    expect(getByText('P')).toBeTruthy();
  });
});
