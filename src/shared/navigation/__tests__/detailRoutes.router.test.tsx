import { router, Slot, Stack, useLocalSearchParams, withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from 'expo-router/js-top-tabs';
import { renderRouter, waitFor } from 'expo-router/testing-library';
import { act } from 'react';
import { Text } from 'react-native';

import LeagueIndex from '../../../../app/league/index';
import MatchIndex from '../../../../app/match/index';
import { AppThemeProvider } from '../../../core/theme';
import {
  leagueDetailHref,
  leagueEntryHref,
  matchComparisonEntryHref,
  matchDetailHref,
  matchEntryHref,
} from '../detailRoutes';

const RootLayout = () => (
  <Stack>
    <Stack.Screen name="index" />
    <Stack.Screen name="league" />
    <Stack.Screen name="match" />
  </Stack>
);
const NestedStackLayout = () => <Stack screenOptions={{ headerShown: false }} />;
const SlotLayout = () => <Slot />;
const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator, undefined, true);

const LeagueTabsLayout = () => (
  <TopTabs>
    <TopTabs.Screen name="matchday" />
  </TopTabs>
);
const MatchTabsLayout = () => (
  <TopTabs>
    <TopTabs.Screen name="compare" />
    <TopTabs.Screen name="events" />
  </TopTabs>
);
const Detail = ({ kind }: { kind: string }) => {
  const { id } = useLocalSearchParams();
  return <Text>{`${kind} ${String(id)}`}</Text>;
};
const Comparison = () => {
  const { awayTeamId, homeTeamId } = useLocalSearchParams();
  return <Text>{`Comparison ${String(homeTeamId)}-${String(awayTeamId)}`}</Text>;
};
const ThemeWrapper = ({ children }: { children: React.ReactNode }) => (
  <AppThemeProvider>{children}</AppThemeProvider>
);

const routes = {
  _layout: RootLayout,
  index: () => <Text>Home</Text>,
  'league/_layout': NestedStackLayout,
  'league/index': LeagueIndex,
  'league/[id]/_layout': SlotLayout,
  'league/[id]/(tabs)/_layout': LeagueTabsLayout,
  'league/[id]/(tabs)/matchday': () => <Detail kind="League matchday" />,
  'match/_layout': NestedStackLayout,
  'match/index': MatchIndex,
  'match/comparison': Comparison,
  'match/[id]/_layout': SlotLayout,
  'match/[id]/(tabs)/_layout': MatchTabsLayout,
  'match/[id]/(tabs)/compare': () => <Detail kind="Match compare" />,
  'match/[id]/(tabs)/events': () => <Detail kind="Match events" />,
};

describe('detail navigation on Expo Router 57', () => {
  it.each([
    [leagueDetailHref(8), '/league/8/matchday', 'League matchday 8'],
    [matchDetailHref(123, { status: 'NS' }), '/match/123/compare', 'Match compare 123'],
    [matchDetailHref(456, { status: 'FT' }), '/match/456/events', 'Match events 456'],
  ])('resolves a concrete detail leaf instead of a parent fallback', async (href, path, text) => {
    const result = renderRouter(routes, { initialUrl: '/', wrapper: ThemeWrapper });

    act(() => router.push(href));

    await waitFor(() => expect(result.getPathname()).toBe(path));
    await waitFor(() => expect(result.getByText(text)).toBeTruthy());
    expect(result.queryByText('Seleziona una lega dalla Home per vedere i dettagli.')).toBeNull();
    expect(result.queryByText('Seleziona un match dalla Home o da una lega.')).toBeNull();
  });

  it.each([
    [leagueEntryHref(8), '/league/8/matchday', 'League matchday 8'],
    [matchEntryHref(123, { status: 'NS' }), '/match/123/compare', 'Match compare 123'],
    [matchEntryHref(456, { status: 'FT' }), '/match/456/events', 'Match events 456'],
    [
      matchComparisonEntryHref({
        awayLeagueId: 2,
        awayTeamId: 20,
        homeLeagueId: 1,
        homeTeamId: 10,
      }),
      '/match/comparison',
      'Comparison 10-20',
    ],
  ])('bridges through the mounted parent navigator', async (href, path, text) => {
    const result = renderRouter(routes, { initialUrl: '/', wrapper: ThemeWrapper });

    act(() => router.push(href));

    await waitFor(() => expect(result.getPathname()).toBe(path));
    await waitFor(() => expect(result.getByText(text)).toBeTruthy());
    expect(result.queryByText('Seleziona una lega dalla Home per vedere i dettagli.')).toBeNull();
    expect(result.queryByText('Seleziona un match dalla Home o da una lega.')).toBeNull();
  });
});
