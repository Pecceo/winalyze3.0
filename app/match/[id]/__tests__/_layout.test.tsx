import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import MatchDetailLayout from '../_layout';

const mockGetMatchHeaderReadModel = jest.fn();
const mockBack = jest.fn();
let mockMatchId = '42';

const readModel = (id: number) => ({
  matchData: {
    id,
    status: 'NS',
    date: '2026-04-25T19:45:00Z',
    league_id: 1,
    home_team_id: 10,
    away_team_id: 11,
  },
  matchEvents: { home: [], away: [] },
  penaltyShootout: { home: [], away: [] },
});

function pendingReadModel() {
  let resolve!: (value: ReturnType<typeof readModel>) => void;
  const promise = new Promise<ReturnType<typeof readModel>>((complete) => {
    resolve = complete;
  });
  return { promise, resolve };
}

jest.mock('expo-router', () => ({
  router: { back: mockBack },
  Slot: () => null,
  useLocalSearchParams: () => ({ id: mockMatchId }),
}));

jest.mock('@/modules/route-headers/services', () => ({
  getMatchHeaderReadModel: (...args: unknown[]) => mockGetMatchHeaderReadModel(...args),
}));

jest.mock('@/app-lib/match/MatchContext', () => ({
  MatchProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/app-lib/match/MatchHeader', () => ({ MatchHeader: () => null }));
jest.mock('@/core/flags', () => ({ isMatchPreMatchMarketPickerEnabled: () => false }));
jest.mock('@/shared/components/MarketFamilyPickerModal', () => ({
  MarketFamilyPickerModal: () => null,
}));
jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({
    colors: {
      accent: '#00aaff',
      accentContrast: '#ffffff',
      background: '#000000',
      textMuted: '#888888',
      textPrimary: '#ffffff',
    },
    radius: { sm: 4 },
    spacing: { sm: 4, md: 8, lg: 16 },
    textVariants: { label: { fontFamily: 'System' } },
  }),
}));

describe('MatchDetailLayout request lifecycle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockGetMatchHeaderReadModel.mockReset();
    mockMatchId = '42';
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('aborts the request and clears its timeout on unmount', () => {
    let requestSignal: AbortSignal | undefined;
    mockGetMatchHeaderReadModel.mockImplementation((_matchId: number, signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise(() => undefined);
    });

    const { unmount } = render(<MatchDetailLayout />);

    expect(requestSignal?.aborted).toBe(false);
    expect(jest.getTimerCount()).toBe(1);

    unmount();

    expect(requestSignal?.aborted).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });
  it('allows an explicit retry after a header request failure', async () => {
    mockGetMatchHeaderReadModel.mockRejectedValue(new Error('network unavailable'));
    const screen = render(<MatchDetailLayout />);
    await waitFor(() => expect(screen.getByTestId('match.error.retry')).toBeTruthy());
    fireEvent.press(screen.getByTestId('match.error.retry'));
    await waitFor(() => expect(mockGetMatchHeaderReadModel).toHaveBeenCalledTimes(2));
  });

  it('ends a blocked RPC at ten seconds with a retryable error', () => {
    mockGetMatchHeaderReadModel.mockImplementation(() => new Promise(() => undefined));
    const screen = render(<MatchDetailLayout />);
    act(() => jest.advanceTimersByTime(9999));
    expect(screen.getByTestId('screen.match.loading')).toBeTruthy();
    act(() => jest.advanceTimersByTime(1));
    expect(screen.getByTestId('screen.match.error')).toBeTruthy();
    expect(screen.getByTestId('match.error.retry')).toBeTruthy();
    expect(mockGetMatchHeaderReadModel).toHaveBeenCalledTimes(1);
    expect((mockGetMatchHeaderReadModel.mock.calls[0]?.[1] as AbortSignal).aborted).toBe(true);
  });

  it('ignores a response that completes after the timeout', async () => {
    const pending = pendingReadModel();
    mockGetMatchHeaderReadModel.mockReturnValue(pending.promise);
    const screen = render(<MatchDetailLayout />);
    act(() => jest.advanceTimersByTime(10000));
    await act(async () => pending.resolve(readModel(42)));
    expect(screen.getByTestId('screen.match.error')).toBeTruthy();
    expect(screen.queryByTestId('screen.match')).toBeNull();
  });

  it('aborts the old fixture and ignores its late result during navigation', async () => {
    const previous = pendingReadModel();
    const current = pendingReadModel();
    mockGetMatchHeaderReadModel
      .mockReturnValueOnce(previous.promise)
      .mockReturnValueOnce(current.promise);
    const screen = render(<MatchDetailLayout />);
    const previousSignal = mockGetMatchHeaderReadModel.mock.calls[0]?.[1] as AbortSignal;
    mockMatchId = '43';
    screen.rerender(<MatchDetailLayout />);
    expect(previousSignal.aborted).toBe(true);
    expect(mockGetMatchHeaderReadModel).toHaveBeenCalledTimes(2);
    await act(async () => previous.resolve(readModel(42)));
    expect(screen.getByTestId('screen.match.loading')).toBeTruthy();
    await act(async () => current.resolve(readModel(43)));
    expect(screen.getByTestId('screen.match')).toBeTruthy();
  });

  it('retries manually after timeout and does not allow the first result to replace it', async () => {
    const previous = pendingReadModel();
    mockGetMatchHeaderReadModel
      .mockReturnValueOnce(previous.promise)
      .mockResolvedValueOnce(readModel(42));
    const screen = render(<MatchDetailLayout />);
    act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByTestId('screen.match.error')).toBeTruthy();
    fireEvent.press(screen.getByTestId('match.error.retry'));
    await act(async () => undefined);
    expect(mockGetMatchHeaderReadModel).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('screen.match')).toBeTruthy();
    await act(async () => previous.resolve(readModel(42)));
    expect(screen.getByTestId('screen.match')).toBeTruthy();
    expect(mockGetMatchHeaderReadModel).toHaveBeenCalledTimes(2);
  });
});
