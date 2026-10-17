import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { ValuebetRow } from '../components/ValuebetRow';
import type { WinAiValuebetRow } from '../services/schemas';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../i18n/register', () => ({
  hw: (_key: string, fallback?: string) => fallback ?? _key,
}));

const makeRow = (leagueCountryFlag: string): WinAiValuebetRow => ({
  id: '1',
  fixtureId: 1,
  leagueId: 10,
  marketId: 20,
  oddId: null,
  marketKey: 'match_total_shots',
  selectionKey: 'over',
  total: 2.5,
  odd: 2,
  outcome: 'pending',
  createdAt: '2026-04-10T10:00:00.000Z',
  kickoffAt: '2026-04-10T12:00:00.000Z',
  fixtureLabel: 'Alpha vs Beta',
  homeTeam: 'Alpha',
  awayTeam: 'Beta',
  homeTeamLogo: null,
  awayTeamLogo: null,
  leagueName: 'Serie A',
  leagueLogo: null,
  leagueCountryFlag,
  marketLabel: 'Shots',
  calibrationRunId: 2,
  modelProbability: 0.7,
  expectedValue: 0.2,
  edge: 0.05,
  confidenceScore: 0.8,
});

describe('ValuebetRow', () => {
  it('shows a new flag source after the previous source failed', () => {
    const view = render(<ValuebetRow row={makeRow('https://flags.test/it.png')} />);
    fireEvent(view.getByTestId('winai-valuebet-country-flag'), 'error');
    expect(view.queryByTestId('winai-valuebet-country-flag')).toBeNull();

    view.rerender(<ValuebetRow row={makeRow('https://flags.test/es.png')} />);

    expect(view.getByTestId('winai-valuebet-country-flag').props.source).toEqual({
      uri: 'https://flags.test/es.png',
    });
  });
});
