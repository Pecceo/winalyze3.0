import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/modules/homepage/home/components/HomeHeader', () => ({ HomeHeader: () => null }));
jest.mock('@/modules/homepage/home/components/HomeBackground', () => ({
  HomeBackground: () => null,
}));
jest.mock('@/modules/homepage/shared/hooks/useHomepagePerfOpen', () => ({
  useHomepagePerfOpen: jest.fn(),
}));
jest.mock('../i18n/register', () => ({
  hd: (_key: string, fallback: string) => fallback,
  registerHomepageDuelsI18n: jest.fn(),
}));
jest.mock('@/modules/homepage/home/hooks/useLeagueFavorites', () => ({
  useLeagueFavorites: () => ({ favoriteLeagueIds: ['8'] }),
}));
jest.mock('../services/preparation', () => ({
  ...jest.requireActual('../services/preparation'),
  verifyTeamContext: jest.fn(async () => ({ status: 'valid' })),
  fetchPreparationCatalog: jest.fn(),
  searchOtherTeams: jest.fn(async () => []),
  fetchOfficialFixture: jest.fn(async () => null),
}));
import { useDuelPreparation } from '../hooks/useDuelPreparation';
import { DuelsTeamsScreen } from '../screens/DuelsTeamsScreen';
import {
  fetchOfficialFixture,
  fetchPreparationCatalog,
  verifyTeamContext,
} from '../services/preparation';
let currentSession: ReturnType<typeof useDuelPreparation>['session'];
function Capture() {
  currentSession = useDuelPreparation().session;
  return <DuelsTeamsScreen />;
}
const h = {
  teamId: 1,
  name: 'Arsenal',
  logo: null,
  leagueId: 8,
  leagueName: 'Premier League',
  country: 'England',
  flag: null,
  seasonId: 80,
  seasonName: '2026/2027',
  verifiedAt: '',
  status: 'valid' as const,
};
const a = { ...h, teamId: 2, name: 'Milan', leagueId: 384, leagueName: 'Serie A', seasonId: 3840 };
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={client}>
        <Capture />
      </QueryClientProvider>
    </ThemeProvider>,
  );
}
beforeEach(() => {
  mockPush.mockClear();
  jest.mocked(fetchOfficialFixture).mockResolvedValue(null);
  currentSession?.reset();
  jest.mocked(fetchPreparationCatalog).mockResolvedValue({
    leagues: [
      {
        id: 8,
        name: 'Premier League',
        logo: null,
        country: 'England',
        flag: null,
        seasonId: 80,
        status: 'valid',
      },
      {
        id: 384,
        name: 'Serie A',
        logo: null,
        country: 'Italy',
        flag: null,
        seasonId: 3840,
        status: 'valid',
      },
    ],
    teams: [h, a],
  });
});
it('shows stable empty slots and disabled CTA without the removed guidance', () => {
  const view = mount();
  expect(view.getByTestId('duel.start')).toBeDisabled();
  expect(view.getByTestId('duel.select.home')).toBeTruthy();
  expect(view.getByTestId('duel.select.away')).toBeTruthy();
  expect(view.queryByText('Completa il Duello')).toBeNull();
  expect(view.queryByTestId('duel.guidance')).toBeNull();
});
it('allows away-first selection, leaves home empty and does not open another picker automatically', async () => {
  const view = mount();
  fireEvent.press(view.getByTestId('duel.select.away'));
  fireEvent.changeText(view.getByPlaceholderText('Scegli la squadra in trasferta'), 'Milan');
  await waitFor(() => expect(view.getByTestId('duel.result.2:384:3840')).toBeTruthy());
  fireEvent.press(view.getByTestId('duel.result.2:384:3840'));
  await waitFor(() =>
    expect(currentSession.getSnapshot().away).toMatchObject({
      status: 'valid',
      team: { teamId: 2 },
    }),
  );
  await waitFor(() =>
    expect(view.queryByPlaceholderText('Scegli la squadra in trasferta')).toBeNull(),
  );
  expect(currentSession.getSnapshot().away.team?.teamId).toBe(2);
  expect(currentSession.getSnapshot().home.team).toBeNull();
});
it('shows only league lists before search and exposes a removable league filter', async () => {
  const view = mount();
  fireEvent.press(view.getByTestId('duel.select.home'));
  await waitFor(() => expect(view.getByTestId('duel.result.league:8')).toBeTruthy());
  expect(view.queryByTestId('duel.filter.all')).toBeNull();
  expect(view.queryByTestId('duel.filter.favorites')).toBeNull();
  expect(view.queryByTestId('duel.filter.leagues')).toBeNull();
  fireEvent.press(view.getByTestId('duel.result.league:8'));
  expect(view.getByTestId('duel.picker.clearLeague')).toBeTruthy();
  expect(view.queryByText('2026/2027')).toBeNull();
});
it('closing modification preserves the pair; duplicates are visible but disabled; text resets on reopen', async () => {
  const view = mount();
  await act(async () => {
    await currentSession.choose('home', h);
    await currentSession.choose('away', a);
  });
  expect(view.getByTestId('duel.start')).not.toBeDisabled();
  fireEvent.press(view.getByTestId('duel.select.away'));
  fireEvent.changeText(view.getByPlaceholderText('Scegli la squadra in trasferta'), 'Arsenal');
  await waitFor(() => expect(view.getByTestId('duel.result.1:8:80')).toBeDisabled());
  fireEvent.press(view.getByTestId('duel.picker.close'));
  expect(currentSession.getSnapshot().away.team?.teamId).toBe(2);
  fireEvent.press(view.getByTestId('duel.select.away'));
  expect(view.getByPlaceholderText('Scegli la squadra in trasferta').props.value).toBe('');
});
it('prepares without routing and exposes the missing integration, then resets', async () => {
  const view = mount();
  await act(async () => {
    await currentSession.choose('home', h);
    await currentSession.choose('away', a);
  });
  fireEvent.press(view.getByTestId('duel.start'));
  await waitFor(() =>
    expect(view.getByTestId('duel.feedback')).toHaveTextContent(
      /L’apertura del confronto non è ancora disponibile/,
    ),
  );
  expect(currentSession.getSnapshot().prepared?.away.leagueId).toBe(384);
  fireEvent.press(view.getByTestId('duel.reset'));
  expect(view.getByTestId('duel.start')).toBeDisabled();
});

it('opens the recovered official fixture with its real ID and status, including after swap', async () => {
  jest.mocked(fetchOfficialFixture).mockResolvedValue({
    id: 123456,
    date: '2026-11-01T15:00:00Z',
    status: 'NS',
    home_team_id: 1,
    away_team_id: 2,
    league_id: 8,
    season_id: 80,
  });
  const view = mount();
  await act(async () => {
    await currentSession.choose('home', h);
    await currentSession.choose('away', { ...h, teamId: 2, name: 'Fiorentina' });
  });
  await waitFor(() => expect(view.getByTestId('duel.official.open')).toBeTruthy());
  fireEvent.press(view.getByTestId('duel.official.open'));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: '/match',
    params: { id: '123456', target: 'compare' },
  });
  expect(view.queryByTestId('duel.edit.home')).toBeNull();
  expect(view.getByText('Fiorentina').props.numberOfLines).toBe(1);
  fireEvent.press(view.getByTestId('duel.swap'));
  await waitFor(() => expect(view.getByTestId('duel.official.open')).toBeTruthy());
  fireEvent.press(view.getByTestId('duel.official.open'));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: '/match',
    params: { id: '123456', target: 'compare' },
  });
  fireEvent.press(view.getByTestId('duel.remove.away'));
  expect(currentSession.getSnapshot().away.team).toBeNull();
  expect(view.queryByTestId('duel.official.open')).toBeNull();
});

it('explains a rejected replacement inside the picker and keeps the previous selection', async () => {
  const view = mount();
  await act(async () => {
    await currentSession.choose('home', h);
  });
  fireEvent.press(view.getByTestId('duel.select.home'));
  fireEvent.changeText(view.getByPlaceholderText('Scegli la squadra in casa'), 'Milan');
  await waitFor(() => expect(view.getByTestId('duel.result.2:384:3840')).toBeTruthy());
  jest
    .mocked(verifyTeamContext)
    .mockResolvedValueOnce({ status: 'invalid', reason: 'seasonExpired' });
  fireEvent.press(view.getByTestId('duel.result.2:384:3840'));
  await waitFor(() =>
    expect(view.getByText('La stagione selezionata non è più corrente.')).toBeTruthy(),
  );
  expect(currentSession.getSnapshot().home).toMatchObject({ team: { teamId: 1 }, status: 'valid' });
  expect(view.getByPlaceholderText('Scegli la squadra in casa')).toBeTruthy();
});
