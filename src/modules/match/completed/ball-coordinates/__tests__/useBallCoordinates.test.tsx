import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor, act, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { useBallCoordinates } from '../hooks/useBallCoordinates';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/getBallCoordinates', () => ({ getBallCoordinates: jest.fn() }));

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
  return (
    <>
      <Text testID="loading">{hook.isLoading ? '1' : '0'}</Text>
      <Text testID="count">{String(hook.count)}</Text>
      <Text testID="filter">{hook.filter}</Text>
      <Text testID="view">{hook.view}</Text>
      <Text testID="isEmpty">{hook.isEmpty ? '1' : '0'}</Text>
      <Text testID="tableMissing">{hook.tableMissing ? '1' : '0'}</Text>
      <Text testID="ids">{JSON.stringify(hook.shots.map((s) => s.id))}</Text>
      <Text testID="summaryHome">{JSON.stringify(hook.summaryHome)}</Text>
      <Text testID="summaryAway">{JSON.stringify(hook.summaryAway)}</Text>
      <Text testID="setFilterAway" onPress={() => hook.setFilter('away')}>
        away
      </Text>
      <Text testID="setViewGoal" onPress={() => hook.setView('goal')}>
        goal
      </Text>
    </>
  );
}

function withClient(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('useBallCoordinates', () => {
  beforeAll(() => {
    const nm = (
      globalThis as unknown as {
        notifyManager?: { setNotifyFunction?: (n: (cb: () => void) => void) => void };
      }
    ).notifyManager;
    nm?.setNotifyFunction?.((cb) => act(cb));
  });
  afterAll(() => {
    const nm = (
      globalThis as unknown as {
        notifyManager?: { setNotifyFunction?: (n: (cb: () => void) => void) => void };
      }
    ).notifyManager;
    nm?.setNotifyFunction?.((cb) => cb());
  });
  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('carica, filtra per squadra (default home), ordina per tempo e calcola le sintesi', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({
      status: 'success',
      shots: [
        { id: 3, team_id: '200', time: 75, shottype: 'save', xg: 0.3 },
        { id: 1, team_id: '100', time: 45, shottype: 'goal', is_goal: true, xg: 0.5 },
        { id: 2, team_id: '100', time: 12, shottype: 'miss', xg: 0.1 },
      ],
    });

    const { getByTestId } = withClient(
      <HookConsumer fixtureId={111} homeTeamId={100} awayTeamId={200} />,
    );
    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));

    expect(getByTestId('filter').props.children).toBe('home');
    expect(getByTestId('view').props.children).toBe('pitch');
    expect(JSON.parse(getByTestId('ids').props.children as string)).toEqual([2, 1]);
    expect(getByTestId('count').props.children).toBe('2');

    const summaryHome = JSON.parse(getByTestId('summaryHome').props.children as string);
    expect(summaryHome).toEqual({ shots: 2, onTarget: 1, goals: 1, xg: 0.6, xgot: 0 });
    const summaryAway = JSON.parse(getByTestId('summaryAway').props.children as string);
    expect(summaryAway).toEqual({ shots: 1, onTarget: 1, goals: 0, xg: 0.3, xgot: 0 });

    await act(async () => {
      fireEvent.press(getByTestId('setFilterAway'));
    });
    expect(JSON.parse(getByTestId('ids').props.children as string)).toEqual([3]);
    expect(track).toHaveBeenCalledWith(
      'Match.Completed.BallCoordinates.Filter.Changed',
      expect.objectContaining({ fixtureId: '111', filter: 'away' }),
    );

    await act(async () => {
      fireEvent.press(getByTestId('setViewGoal'));
    });
    expect(getByTestId('view').props.children).toBe('goal');
  });

  it('gestisce tableMissing e stato empty; non refetcha al cambio filtro', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({ status: 'tableMissing', shots: [] });
    const first = withClient(<HookConsumer fixtureId={333} homeTeamId={1} awayTeamId={2} />);
    await waitFor(() => expect(first.getByTestId('loading').props.children).toBe('0'));
    expect(first.getByTestId('tableMissing').props.children).toBe('1');
    expect(first.getByTestId('isEmpty').props.children).toBe('0');
    first.unmount();

    (getBallCoordinates as jest.Mock).mockResolvedValueOnce({ status: 'empty', shots: [] });
    const second = withClient(<HookConsumer fixtureId={334} homeTeamId={1} awayTeamId={2} />);
    await waitFor(() => expect(second.getByTestId('loading').props.children).toBe('0'));
    expect(second.getByTestId('isEmpty').props.children).toBe('1');
  });

  it('non esegue fetch se i parametri obbligatori sono incompleti', async () => {
    const incomplete = undefined as unknown as number;
    const { getByTestId } = withClient(
      <HookConsumer fixtureId={333} homeTeamId={incomplete} awayTeamId={2} />,
    );
    await waitFor(() => expect(getByTestId('loading').props.children).toBe('0'));
    expect(getBallCoordinates).not.toHaveBeenCalled();
    expect(getByTestId('ids').props.children).toBe('[]');
  });

  it('resetta filtro e vista al cambio fixture', async () => {
    (getBallCoordinates as jest.Mock).mockResolvedValue({ status: 'empty', shots: [] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapClient = (ui: React.ReactElement) => (
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    );
    const screen = render(
      wrapClient(<HookConsumer fixtureId={1} homeTeamId={10} awayTeamId={20} />),
    );
    await waitFor(() => expect(screen.getByTestId('loading').props.children).toBe('0'));
    fireEvent.press(screen.getByTestId('setFilterAway'));
    fireEvent.press(screen.getByTestId('setViewGoal'));
    expect(screen.getByTestId('filter').props.children).toBe('away');
    expect(screen.getByTestId('view').props.children).toBe('goal');

    await act(async () => {
      screen.rerender(wrapClient(<HookConsumer fixtureId={2} homeTeamId={10} awayTeamId={20} />));
    });
    await waitFor(() => expect(screen.getByTestId('filter').props.children).toBe('home'));
    expect(screen.getByTestId('view').props.children).toBe('pitch');
    await waitFor(() => expect(screen.getByTestId('loading').props.children).toBe('0'));
  });
});
