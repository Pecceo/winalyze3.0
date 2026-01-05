import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor, act, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { useBallCoordinates } from '../hooks/useBallCoordinates';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/getBallCoordinates', () => ({
  getBallCoordinates: jest.fn(),
}));

jest.setTimeout(15000);

const { getBallCoordinates } = jest.requireMock('../services/getBallCoordinates');
const { track } = jest.requireMock('@/core/analytics');

function HookConsumer(props: {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
}) {
  const hook = useBallCoordinates({
    fixtureId: props.fixtureId,
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
  });

  // Expose relevant state/actions via test ids
  return (
    <>
      <Text testID="loading">{hook.isLoading ? '1' : '0'}</Text>
      <Text testID="error">{hook.isError ? '1' : '0'}</Text>
      <Text testID="count">{String(hook.count)}</Text>
      <Text testID="filter">{hook.filter}</Text>
      <Text testID="selectedIndex">{String(hook.selectedIndex)}</Text>
      <Text testID="selectedShotId">{hook.selectedShot ? String(hook.selectedShot.id) : ''}</Text>
      <Text testID="isEmpty">{hook.isEmpty ? '1' : '0'}</Text>
      <Text testID="tableMissing">{hook.tableMissing ? '1' : '0'}</Text>
      <Text testID="shots">{JSON.stringify(hook.shots)}</Text>
      <Text testID="next" onPress={() => hook.next()}>
        next
      </Text>
      <Text testID="prev" onPress={() => hook.prev()}>
        prev
      </Text>
      <Text testID="setFilterHome" onPress={() => hook.setFilter('home')}>
        home
      </Text>
      <Text testID="setFilterAway" onPress={() => hook.setFilter('away')}>
        away
      </Text>
  <Text testID="setIndex2" onPress={() => hook.selectIndex(2)}>
        set2
      </Text>
    </>
  );
}

function withClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('useBallCoordinates (integration-light)', () => {
  beforeAll(() => {
    const maybeNotifyManager = (globalThis as unknown as {
      notifyManager?: { setNotifyFunction?: (notify: (callback: () => void) => void) => void };
    }).notifyManager;

    maybeNotifyManager?.setNotifyFunction?.((callback) => act(callback));
  });

  afterAll(() => {
    const maybeNotifyManager = (globalThis as unknown as {
      notifyManager?: { setNotifyFunction?: (notify: (callback: () => void) => void) => void };
    }).notifyManager;

    maybeNotifyManager?.setNotifyFunction?.((callback) => callback());
  });

  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('carica, filtra per squadra e ordina per tempo', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({
      shots: [
        { id: 3, team_id: '200', time: 75, shottype: 'saved', situation: null, bodypart: null },
        { id: 1, team_id: '100', time: 45, shottype: 'goal', situation: null, bodypart: null },
        { id: 2, team_id: '100', time: 12, shottype: 'missed', situation: null, bodypart: null },
      ],
      tableMissing: false,
    });

    const { getByTestId } = withClient(
      <HookConsumer fixtureId={111} homeTeamId={100} awayTeamId={200} />,
    );

    expect(getByTestId('loading').props.children).toBe('1');

    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));

    const [fixtureArg, signalArg] = (getBallCoordinates as jest.Mock).mock.calls[0];
    expect(fixtureArg).toBe(111);
    expect(signalArg).toBeDefined();
    expect(typeof signalArg?.aborted).toBe('boolean');

    // Default filtro: home (100) -> shots con team_id 100 ordinati per time asc: id 2 (12), id 1 (45)
    type ShotLite = { id: number };
    const shots = JSON.parse(getByTestId('shots').props.children as string) as ShotLite[];
    expect(shots.map((s: ShotLite) => s.id)).toEqual([2, 1]);
    expect(getByTestId('count').props.children).toBe('2');
    expect(getByTestId('isEmpty').props.children).toBe('0');

    // Cambia filtro su away
    await act(async () => {
      fireEvent.press(getByTestId('setFilterAway'));
    });
    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));

    const shotsAway = JSON.parse(getByTestId('shots').props.children as string) as ShotLite[];
    expect(shotsAway.map((s: ShotLite) => s.id)).toEqual([3]);
    expect(getByTestId('count').props.children).toBe('1');
    expect(track).toHaveBeenCalledWith(
      'Match.Completed.BallCoordinates.Filter.Changed',
      expect.objectContaining({
        fixtureId: '111',
        filter: 'away',
      }),
    );
  });

  it('ignora record senza time valido e non refetcha al cambio filtro', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({
      shots: [
        { id: 1, team_id: '100', time: null, shottype: 'goal', situation: null, bodypart: null },
        { id: 2, team_id: '100', time: 55, shottype: 'missed', situation: null, bodypart: null },
        { id: 3, team_id: '200', time: 12, shottype: 'saved', situation: null, bodypart: null },
      ],
      tableMissing: false,
    });

    const { getByTestId } = withClient(
      <HookConsumer fixtureId={444} homeTeamId={100} awayTeamId={200} />,
    );

    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));

    const shotsHome = JSON.parse(getByTestId('shots').props.children as string) as Array<{ id: number }>;
    expect(shotsHome.map((s) => s.id)).toEqual([2]);

    await act(async () => {
      fireEvent.press(getByTestId('setFilterAway'));
    });

    const shotsAway = JSON.parse(getByTestId('shots').props.children as string) as Array<{ id: number }>;
    expect(shotsAway.map((s) => s.id)).toEqual([3]);
    expect(getBallCoordinates).toHaveBeenCalledTimes(1);
  });

  it('selezione next/prev con wrap e tracking', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({
      shots: [
        { id: 10, team_id: '100', time: 30, shottype: 'missed', situation: null, bodypart: null },
        { id: 11, team_id: '100', time: 60, shottype: 'goal', situation: null, bodypart: null },
      ],
      tableMissing: false,
    });

    const { getByTestId } = withClient(
      <HookConsumer fixtureId={222} homeTeamId={100} awayTeamId={200} />,
    );

    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));

    // Default selectedIndex 0 -> primo ordered shot: id 10
    expect(getByTestId('selectedShotId').props.children).toBe('10');

    // next -> id 11
    await act(async () => {
      fireEvent.press(getByTestId('next'));
    });
    expect(getByTestId('selectedShotId').props.children).toBe('11');

    // next wrap -> torna a id 10
    await act(async () => {
      fireEvent.press(getByTestId('next'));
    });
    expect(getByTestId('selectedShotId').props.children).toBe('10');

    // setSelectedIndex(2) -> wrap su count 2 => index 0 => id 10 e tracking Shot.Selected
    await act(async () => {
      fireEvent.press(getByTestId('setIndex2'));
    });

    expect(track).toHaveBeenCalledWith(
      'Match.Completed.BallCoordinates.Shot.Selected',
      expect.objectContaining({
        fixtureId: '222',
        index: 0,
        shotId: '10',
      }),
    );
  });

  it('gestisce tableMissing e stato empty', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({ shots: [], tableMissing: true });

    const render1 = withClient(<HookConsumer fixtureId={333} homeTeamId={1} awayTeamId={2} />);
    const { getByTestId } = render1;

    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));
    expect(getByTestId('tableMissing').props.children).toBe('1');
    expect(getByTestId('isEmpty').props.children).toBe('0');

    // Now no tableMissing but empty list => isEmpty true
    (getBallCoordinates as jest.Mock).mockResolvedValueOnce({ shots: [], tableMissing: false });
    // smonta e ricrea con un nuovo QueryClient per evitare cache
    render1.unmount();
    const { getByTestId: getByTestId2 } = withClient(
      <HookConsumer fixtureId={333} homeTeamId={1} awayTeamId={2} />,
    );

    await waitFor(() => expect(getByTestId2('loading').props.children).toBe('0'));
    expect(getByTestId2('tableMissing').props.children).toBe('0');
    expect(getByTestId2('isEmpty').props.children).toBe('1');
  });

  it('non esegue fetch se i parametri obbligatori sono incompleti', async () => {
    const incompleteId = undefined as unknown as number;
    const { getByTestId } = withClient(
      <HookConsumer fixtureId={333} homeTeamId={incompleteId} awayTeamId={2} />,
    );

    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));
    expect(getBallCoordinates).not.toHaveBeenCalled();
    expect(getByTestId('shots').props.children).toBe('[]');
  });
});
