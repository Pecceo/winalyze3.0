// File: src/modules/leagues/matchday/__tests__/MatchdayScreen.test.tsx
// Obiettivo: coprire gli stati principali di MatchdayScreen (feature flag, loading/error/empty),
// le interazioni prev/next round e la griglia giornate.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayScreen } from '../screens/MatchdayScreen';
import { getLocalCalendarDateKey } from '../utils/format';

const mockMd = jest.fn((_k: string, fallback: string, params?: Record<string, unknown>) => {
  if (params?.round) return fallback.replace('{{round}}', String(params.round));
  if (params?.count) return fallback.replace('{{count}}', String(params.count));
  return fallback;
});

jest.mock('../hooks/useMatchdayMatches');
jest.mock('@/src/core/flags');
jest.mock('@/src/core/analytics');
jest.mock('@/src/core/i18n', () => ({
  t: (_k: string, fallback?: string) => fallback ?? _k,
  useLocale: () => 'it',
}));
jest.mock('@/core/i18n', () => ({
  getLocale: () => 'it',
  t: (_k: string, fallback?: string) => fallback ?? _k,
  useLocale: () => 'it',
}));
jest.mock('../i18n/register', () => ({
  md: (...args: [string, string, Record<string, unknown>?]) => mockMd(...args),
  registerMatchdayI18n: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));

type QueryMock = {
  data: unknown;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: jest.Mock;
};

const { useLeagueMatchdayReadModel, useLeagueScheduleIndex, useLeagueRecoveryFixtures } = jest.requireMock(
  '../hooks/useMatchdayMatches',
) as {
  useLeagueMatchdayReadModel: jest.Mock;
  useLeagueScheduleIndex: jest.Mock;
  useLeagueRecoveryFixtures: jest.Mock;
};
const { isLeaguesMatchdayEnabled } = jest.requireMock('@/src/core/flags') as {
  isLeaguesMatchdayEnabled: jest.Mock;
};

function makeQueryMock(overrides: Partial<QueryMock> = {}): QueryMock {
  const rawData = Object.prototype.hasOwnProperty.call(overrides, 'data') ? overrides.data : {
    rounds: [],
    defaultRound: null,
    selectedRound: null,
    fixtures: [],
  };
  const data = rawData as {
    rounds?: string[];
    roundMetadata?: Record<string, unknown>;
    [key: string]: unknown;
  };
  const inferredMetadata = Object.fromEntries(
    (data?.rounds ?? []).map((round) => {
      const roundLabel = round.split(':').at(-1) ?? round;
      const stageId = round.split(':')[1] ?? 'test-stage';
      const number = /^\d+$/.test(roundLabel) ? Number(roundLabel) : null;
      return [round, {
        stageId,
        roundId: `id-${roundLabel}`,
        stageLabel: null,
        roundLabel,
        roundOrder: number,
        orderReliable: number !== null,
        sequenceComplete: false,
        rosterComplete: false,
      }];
    }),
  );
  return {
    data: rawData === undefined
      ? undefined
      : { ...data, roundMetadata: { ...inferredMetadata, ...(data?.roundMetadata ?? {}) } },
    isLoading: overrides.isLoading ?? false,
    isFetching: overrides.isFetching ?? false,
    error: overrides.error ?? null,
    refetch: overrides.refetch ?? jest.fn(),
  };
}

describe('MatchdayScreen', () => {
  beforeEach(() => {
    mockMd.mockClear();
    isLeaguesMatchdayEnabled.mockReturnValue(true);
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock());
    useLeagueScheduleIndex.mockReturnValue({ data: undefined });
    useLeagueRecoveryFixtures.mockReturnValue({ data: [], isLoading: false, error: null });
  });

  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('mostra empty state se la feature è disabilitata', () => {
    isLeaguesMatchdayEnabled.mockReturnValue(false);

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByText('Feature temporaneamente disabilitata')).toBeTruthy();
  });

  it('does not expose a canonical round key when its display metadata is temporarily unusable', () => {
    const key = '2332:2449:2719';
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock({
      data: {
        rounds: [key],
        defaultRound: key,
        selectedRound: key,
        fixtures: [],
        roundMetadata: {
          [key]: {
            seasonId: '2332', stageId: '2449', roundId: '2719',
            stageLabel: null, roundLabel: key, roundOrder: null,
            orderReliable: false, sequenceComplete: false, rosterComplete: false,
          },
        },
      },
    }));

    const { getByText, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByText('Turno')).toBeTruthy();
    expect(queryByText(key)).toBeNull();
  });

  it('does not turn a numeric provider round id into a matchday number', () => {
    const key = '2332:2449:381012';
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock({
      data: {
        rounds: [key],
        defaultRound: key,
        selectedRound: key,
        fixtures: [],
        roundMetadata: {
          [key]: {
            seasonId: '2332', stageId: '2449', roundId: '381012',
            stageLabel: 'Regular Season', roundLabel: '381012', roundOrder: null,
            orderReliable: false, sequenceComplete: false, rosterComplete: false,
          },
        },
      },
    }));

    const { getByText, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByText('Turno')).toBeTruthy();
    expect(queryByText('Giornata 381012')).toBeNull();
    expect(queryByText('381012')).toBeNull();
  });

  it('uses trusted round order and stage label instead of a numeric provider id', () => {
    const key = '2332:2449:381012';
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock({
      data: {
        rounds: [key],
        defaultRound: key,
        selectedRound: key,
        fixtures: [],
        roundMetadata: {
          [key]: {
            seasonId: '2332', stageId: '2449', roundId: '381012',
            stageLabel: 'Regular Season', roundLabel: '381012', roundOrder: 16,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
        },
      },
    }));

    const { getByText, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByText('Giornata 16')).toBeTruthy();
    expect(queryByText('Regular Season · Giornata 16')).toBeNull();
    expect(queryByText('381012')).toBeNull();
  });

  it('shows independent numeric grids for distinct phases with reliable order', async () => {
    const firstKey = '2026:stage-a:round-1';
    const secondKey = '2026:stage-a:round-2';
    const thirdKey = '2026:stage-b:round-1';
    const fourthKey = '2026:stage-b:round-2';
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock({
      data: {
        rounds: [firstKey, secondKey, thirdKey, fourthKey],
        defaultRound: firstKey,
        selectedRound: firstKey,
        fixtures: [],
        roundMetadata: {
          [firstKey]: {
            seasonId: '2026', stageId: 'stage-a', roundId: 'round-1',
            stageLabel: 'Apertura', roundLabel: '1', roundOrder: 1,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
          [secondKey]: {
            seasonId: '2026', stageId: 'stage-a', roundId: 'round-2',
            stageLabel: 'Apertura', roundLabel: '2', roundOrder: 2,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
          [thirdKey]: {
            seasonId: '2026', stageId: 'stage-b', roundId: 'round-1',
            stageLabel: 'Clausura', roundLabel: '1', roundOrder: 1,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
          [fourthKey]: {
            seasonId: '2026', stageId: 'stage-b', roundId: 'round-2',
            stageLabel: 'Clausura', roundLabel: '2', roundOrder: 2,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
        },
      },
    }));

    const { getByTestId, queryByTestId, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);
    fireEvent.press(getByTestId('matchday.roundSelector'));

    await waitFor(() => expect(getByTestId('matchday.roundGrid.2026:stage-a')).toBeTruthy());
    expect(getByTestId('matchday.roundGrid.2026:stage-b')).toBeTruthy();
    expect(queryByTestId('matchday.roundList.2026:stage-a')).toBeNull();
    expect(queryByTestId('matchday.roundList.2026:stage-b')).toBeNull();
    expect(getByTestId('matchday.roundGrid.2026:stage-a').props.style.justifyContent).toBe('flex-start');
    expect(queryByText('giocata')).toBeNull();
    expect(queryByText('corrente')).toBeNull();
    expect(queryByText('futura')).toBeNull();
    const firstCell = StyleSheet.flatten(getByTestId(`matchday.roundCell.${firstKey}`).props.style);
    const secondCell = StyleSheet.flatten(getByTestId(`matchday.roundCell.${secondKey}`).props.style);
    expect(firstCell.flexBasis).toBeGreaterThanOrEqual(44);
    expect(secondCell.flexBasis).toBe(firstCell.flexBasis);
  });

  it('shows a completed recovery from another round in the recovery section for its played date', () => {
    const selectedKey = '27947:stage-a:round-selected';
    const originKey = '27947:stage-a:round-two';
    const selectedFixture = {
      id: 'selected-day-match',
      league_id: '462',
      season_id: '27947',
      stage_id: 'stage-a',
      round_id: 'round-selected',
      round: '3',
      date: '2026-10-19T15:00:00Z',
      status: 'FT',
      score_home: 0,
      score_away: 0,
      home_team: { id: 'home-selected', name: 'Selected Home', logo: null },
      away_team: { id: 'away-selected', name: 'Selected Away', logo: null },
    };
    const recoveredFixture = {
      id: 'origin-9',
      league_id: '462',
      season_id: '27947',
      stage_id: 'stage-a',
      round_id: 'round-two',
      round: '2',
      date: '2026-10-19T18:00:00Z',
      status: 'FT',
      score_home: 1,
      score_away: 0,
      home_team: { id: 'home-origin', name: 'Origin Home', logo: null },
      away_team: { id: 'away-origin', name: 'Origin Away', logo: null },
    };
    const sourceDates = [
      '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
      '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17',
      '2026-10-19',
    ];
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock({
      data: {
        rounds: [selectedKey, originKey],
        defaultRound: selectedKey,
        selectedRound: selectedKey,
        fixtures: [selectedFixture],
        roundMetadata: {
          [selectedKey]: {
            seasonId: '27947', stageId: 'stage-a', roundId: 'round-selected',
            stageLabel: 'Liga Portugal', roundLabel: '3', roundOrder: 3,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
          [originKey]: {
            seasonId: '27947', stageId: 'stage-a', roundId: 'round-two',
            stageLabel: 'Liga Portugal', roundLabel: '2', roundOrder: 2,
            orderReliable: true, sequenceComplete: false, rosterComplete: false,
          },
        },
      },
    }));
    useLeagueScheduleIndex.mockReturnValue({
      data: {
        league_id: 462,
        season_id: 27947,
        completeness: 'complete',
        snapshot_as_of: null,
        unassigned_fixture_count: 0,
        fixtures: [
          ...sourceDates.map((date, index) => ({
            fixture_id: `origin-${index + 1}`,
            stage_id: 'stage-a',
            round_id: 'round-two',
            kickoff_at: `${date}T18:00:00Z`,
            status: 'FT',
            has_kickoff_at: true,
          })),
          {
            fixture_id: 'selected-day-match',
            stage_id: 'stage-a',
            round_id: 'round-selected',
            kickoff_at: selectedFixture.date,
            status: 'FT',
            has_kickoff_at: true,
          },
        ],
      },
    });
    useLeagueRecoveryFixtures.mockReturnValue({
      data: [recoveredFixture],
      isLoading: false,
      error: null,
    });

    const { getByTestId, getByText, getAllByText, queryByText } = renderWithTheme(
      <MatchdayScreen leagueId="462" seasonId="27947" />,
    );

    expect(useLeagueRecoveryFixtures).toHaveBeenCalledWith('462', '27947', ['origin-9'], true);
    expect(getByTestId('matchday.card.origin-9')).toBeTruthy();
    expect(getByTestId(`matchday.recoveries.header.${getLocalCalendarDateKey(recoveredFixture.date)}`)).toBeTruthy();
    expect(getByTestId('matchday.recoveries.count').props.children).toBe('1 partita');
    expect(queryByText('Recupero della 2')).toBeNull();
    expect(queryByText('Recupero di giornata')).toBeNull();
    expect(getAllByText('Origin Home')).toHaveLength(1);
    expect(getByText('Selected Home')).toBeTruthy();
  });

  it('renderizza lo stato di loading', () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({ isLoading: true, isFetching: true, data: undefined }),
    );

    const { getByLabelText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByLabelText('Caricamento partite...')).toBeTruthy();
  });

  it('renderizza lo stato di errore e chiama refetch su retry', () => {
    const refetch = jest.fn();
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({ error: new Error('boom'), refetch }),
    );

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    fireEvent.press(getByText('Riprova'));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renderizza lo stato empty con round selezionato', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Giornata 1'],
          defaultRound: 'Giornata 1',
          selectedRound: 'Giornata 1',
          fixtures: [],
        },
      }),
    );

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => {
      expect(getByText('Nessuna partita disponibile per la Giornata 1')).toBeTruthy();
    });
  });

  it('con default null invita a scegliere un turno e mantiene utilizzabile il selettore', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['26808:700:13'],
          roundMetadata: {
            '26808:700:13': {
              seasonId: '26808',
              stageId: '700',
              roundId: '13',
              stageLabel: 'Apertura',
              roundLabel: 'Giornata 13',
              roundOrder: null,
              orderReliable: false,
              sequenceComplete: false,
              rosterComplete: false,
            },
          },
          defaultRound: null,
          selectedRound: null,
          fixtures: [],
        },
      }),
    );

    const { getAllByText, getByTestId, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getAllByText('Seleziona giornata')).toHaveLength(2);
    expect(queryByText('Nessuna partita disponibile per questa giornata')).toBeNull();
    fireEvent.press(getByTestId('matchday.roundSelector'));
    await waitFor(() => expect(getByTestId('matchday.roundCell.26808:700:13')).toBeTruthy());
  });

  it('permette la navigazione prev/next tra i round', async () => {
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) =>
      makeQueryMock({
        data: {
          rounds: ['1', '2', '3'],
          defaultRound: '2',
          selectedRound: selectedRound || '2',
          fixtures: [],
        },
      }),
    );

    const { getByTestId, getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => getByText('Giornata 2'));

    fireEvent.press(getByTestId('matchday.nextRoundButton'));
    await waitFor(() => getByText('Giornata 3'));

    fireEvent.press(getByTestId('matchday.prevRoundButton'));
    await waitFor(() => getByText('Giornata 2'));
  });

  it('non presenta G1 e G3 come turni consecutivi se G2 manca', () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['1', '3'],
          defaultRound: '1',
          selectedRound: '1',
          fixtures: [],
        },
      }),
    );

    const { getByTestId } = renderWithTheme(<MatchdayScreen leagueId="1" />);
    expect(getByTestId('matchday.nextRoundButton').props.accessibilityState.disabled).toBe(true);
  });

  it('non mostra le fixture del round precedente durante il caricamento del nuovo round', async () => {
    let secondRoundResolved = false;
    const firstRound = {
      rounds: ['1', '2'],
      defaultRound: '1',
      selectedRound: '1',
      fixtures: [
        {
          id: 'round-1-match',
          date: '2026-04-01T18:00:00Z',
          status: 'POST',
          home_team: { id: 'home-1', name: 'Old Home' },
          away_team: { id: 'away-1', name: 'Old Away' },
        },
      ],
    };
    const secondRound = {
      rounds: ['1', '2'],
      defaultRound: '1',
      selectedRound: '2',
      fixtures: [
        {
          id: 'round-2-match',
          date: '2026-04-08T18:00:00Z',
          status: 'NS',
          home_team: { id: 'home-2', name: 'New Home' },
          away_team: { id: 'away-2', name: 'New Away' },
        },
      ],
    };
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) => {
      if (selectedRound === '2' && !secondRoundResolved) {
        return makeQueryMock({ data: undefined, isLoading: true, isFetching: true });
      }
      return makeQueryMock({ data: selectedRound === '2' ? secondRound : firstRound });
    });

    const { getByLabelText, getByTestId, getByText, queryByTestId, queryByText, rerender } = renderWithTheme(
      <MatchdayScreen leagueId="1" />,
    );

    expect(getByText('Old Home')).toBeTruthy();
    expect(getByTestId('matchday.card.round-1-match')).toBeTruthy();
    fireEvent.press(getByTestId('matchday.nextRoundButton'));

    await waitFor(() => expect(getByLabelText('Caricamento partite...')).toBeTruthy());
    expect(getByTestId('matchday.roundLoading')).toBeTruthy();
    expect(queryByTestId('matchday.roundLoading')).toBeTruthy();
    expect(queryByText('Turno')).toBeNull();
    expect(queryByText('Old Home')).toBeNull();
    expect(queryByText('Old Away')).toBeNull();
    expect(queryByTestId('matchday.card.round-1-match')).toBeNull();

    secondRoundResolved = true;
    rerender(
      <ThemeProvider theme={baseTheme}>
        <MatchdayScreen leagueId="1" />
      </ThemeProvider>,
    );
    await waitFor(() => expect(getByText('New Home')).toBeTruthy());
    expect(queryByText('Old Home')).toBeNull();
    expect(queryByTestId('matchday.card.round-1-match')).toBeNull();
  });

  it('mostra il sottotitolo con il solo range date esteso', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['1'],
          defaultRound: '1',
          selectedRound: '1',
          fixtures: [
            { id: 'a', date: '2026-07-11T18:00:00Z', status: 'NS' },
            { id: 'b', date: '2026-07-13T18:00:00Z', status: 'NS' },
          ],
        },
      }),
    );

    const { getByText, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => {
      expect(getByText('11 – 13 luglio')).toBeTruthy();
    });
    expect(queryByText(/2 partite/i)).toBeNull();
  });

  it('esclude dal range del turno la data non confermata di una partita rinviata', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['1'],
          defaultRound: '1',
          selectedRound: '1',
          fixtures: [
            { id: 'scheduled', date: '2026-07-11T18:00:00Z', status: 'NS' },
            { id: 'postponed', date: '2026-07-13T18:00:00Z', status: 'POSTPONED' },
          ],
        },
      }),
    );

    const { getByText, queryByText, queryByTestId, getByTestId, getAllByText } = renderWithTheme(
      <MatchdayScreen leagueId="1" />,
    );

    await waitFor(() => {
      expect(getByText('11 luglio')).toBeTruthy();
    });
    expect(queryByText('11 – 13 luglio')).toBeNull();
    expect(queryByTestId('matchday.recoveries')).toBeNull();
    expect(getByTestId('matchday.card.postponed')).toBeTruthy();
    expect(getByText('Data da confermare')).toBeTruthy();
    expect(getAllByText('Rinviata')).toHaveLength(1);
  });

  it('non crea un range data quando tutte le fixture del turno sono rinviate', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['1'],
          defaultRound: '1',
          selectedRound: '1',
          fixtures: [
            { id: 'postponed-a', date: '2026-07-11T18:00:00Z', status: 'POST' },
            { id: 'postponed-b', date: '2026-07-13T18:00:00Z', status: 'POSTPONED' },
          ],
        },
      }),
    );

    const { getAllByText, queryByText, getByTestId } = renderWithTheme(
      <MatchdayScreen leagueId="1" />,
    );

    await waitFor(() => {
      expect(getByTestId('matchday.card.postponed-a')).toBeTruthy();
    });
    expect(getAllByText('Data da confermare')).toHaveLength(1);
    expect(queryByText('11 – 13 luglio')).toBeNull();
    expect(queryByText('11 luglio')).toBeNull();
    expect(queryByText('13 luglio')).toBeNull();
  });

  it('inserisce la fixture FT isolata nello stesso round sotto Recuperi e la data giocata', async () => {
    const selectedRound = '27947:77482730:409386';
    const dates = [
      '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
      '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17',
      '2026-10-19',
    ];
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock({
      data: {
        rounds: [selectedRound],
        defaultRound: selectedRound,
        selectedRound,
        roundMetadata: {
          [selectedRound]: {
            seasonId: '27947',
            stageId: '77482730',
            roundId: '409386',
            stageLabel: 'Liga Portugal',
            roundLabel: '2',
            roundOrder: 2,
            orderReliable: true,
            sequenceComplete: false,
            rosterComplete: false,
          },
        },
        fixtures: dates.map((date, index) => ({
          id: index === 8 ? 'recovered-later' : `round-match-${index + 1}`,
          league_id: '462',
          season_id: '27947',
          stage_id: '77482730',
          round_id: '409386',
          round: '2',
          date: `${date}T18:00:00Z`,
          status: 'FT',
          home_team: { id: `h-${index}`, name: `Home ${index}` },
          away_team: { id: `a-${index}`, name: `Away ${index}` },
        })),
      },
    }));

    const { getByTestId, queryByText } = renderWithTheme(<MatchdayScreen leagueId="462" />);

    await waitFor(() => {
      expect(getByTestId('matchday.card.recovered-later')).toBeTruthy();
    });
    expect(getByTestId('matchday.recoveries.count').props.children).toBe('1 partita');
    expect(getByTestId(`matchday.recoveries.header.${getLocalCalendarDateKey('2026-10-19T18:00:00Z')}`)).toBeTruthy();
    expect(queryByText('Recupero di giornata')).toBeNull();
    expect(queryByText('Copertura parziale')).toBeNull();
  });

  it('non include fixture con stato null o sconosciuto nel range data del turno', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['1'],
          defaultRound: '1',
          selectedRound: '1',
          fixtures: [
            { id: 'scheduled', date: '2026-07-11T18:00:00Z', status: 'NS' },
            { id: 'null-status', date: '2026-07-13T18:00:00Z', status: null },
          ],
        },
      }),
    );

    const { getByText, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => {
      expect(getByText('11 luglio')).toBeTruthy();
    });
    expect(queryByText('11 – 13 luglio')).toBeNull();
    expect(getByText('Data non verificata')).toBeTruthy();
    expect(getByText('Stato non disponibile')).toBeTruthy();
  });

  it('in modalita domestic_cup mostra name_round senza prefisso giornata', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Quarti di finale', 'Semifinali'],
          defaultRound: 'Quarti di finale',
          selectedRound: 'Quarti di finale',
          fixtures: [],
        },
      }),
    );

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => getByText('Quarti di finale'));
  });

  it('apre la griglia giornate e seleziona un round dalla cella', async () => {
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) =>
      makeQueryMock({
        data: {
          rounds: ['1', '2', '3'],
          defaultRound: '2',
          selectedRound: selectedRound || '2',
          fixtures: [],
        },
      }),
    );

    const { getByTestId, getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    fireEvent.press(getByTestId('matchday.roundSelector'));

    await waitFor(() => getByTestId('matchday.roundSheet'));
    // ordine naturale delle celle + selezione del default
    const cellDefault = getByTestId('matchday.roundCell.2');
    expect(cellDefault.props.accessibilityState?.selected).toBe(true);

    fireEvent.press(getByTestId('matchday.roundCell.3'));
    await waitFor(() => getByText('Giornata 3'));
  });

  it('resets round and closes the sheet when the league changes', async () => {
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) =>
      makeQueryMock({
        data: {
          rounds: ['1', '2', '3'],
          defaultRound: '2',
          selectedRound: selectedRound || '2',
          fixtures: [],
        },
      }),
    );

    const view = renderWithTheme(<MatchdayScreen leagueId="1" seasonId={2025} />);
    fireEvent.press(view.getByTestId('matchday.nextRoundButton'));
    await waitFor(() => expect(view.getByText('Giornata 3')).toBeTruthy());
    fireEvent.press(view.getByTestId('matchday.roundSelector'));
    expect(view.getByTestId('matchday.roundSheet')).toBeTruthy();

    view.rerender(
      <ThemeProvider theme={baseTheme}>
        <MatchdayScreen leagueId="2" seasonId={2025} />
      </ThemeProvider>,
    );

    await waitFor(() => expect(view.getByText('Giornata 2')).toBeTruthy());
    expect(view.queryByTestId('matchday.roundSheet')).toBeNull();
    expect(view.getByTestId('matchday.roundSelector').props.accessibilityState).toEqual({
      expanded: false,
    });
  });

  it('per le coppe la griglia usa la lista verticale con etichette formattate', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Quarter-Finals', 'Semi-Finals'],
          defaultRound: 'Quarter-Finals',
          selectedRound: 'Quarter-Finals',
          fixtures: [],
        },
      }),
    );

    const { getByTestId } = renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    fireEvent.press(getByTestId('matchday.roundSelector'));
    await waitFor(() => getByTestId('matchday.roundCell.Semi-Finals'));
  });

  it('in modalita domestic_cup traduce i round inglesi con chiave i18n dedicata', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Quarter-Finals'],
          defaultRound: 'Quarter-Finals',
          selectedRound: 'Quarter-Finals',
          fixtures: [],
        },
      }),
    );

    renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => {
      expect(mockMd).toHaveBeenCalledWith('roundNames.quarterFinals', 'Quarter-Finals');
    });
  });

  it('in modalita domestic_cup traduce 16th Finals', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['16th Finals'],
          defaultRound: '16th Finals',
          selectedRound: '16th Finals',
          fixtures: [],
        },
      }),
    );

    renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => {
      expect(mockMd).toHaveBeenCalledWith('roundNames.sixteenthFinals', '16th Finals');
    });
  });
});
