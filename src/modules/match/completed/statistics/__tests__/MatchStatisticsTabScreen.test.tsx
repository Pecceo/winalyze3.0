import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';
import { getFlag, isMatchCompletedStatisticsEnabled } from '@/core/flags';
import { logger } from '@/core/logger/logger';

import { useMatchStatistics } from '../hooks/useMatchStatistics';
import { MatchStatisticsTabScreen } from '../screens/MatchStatisticsTabScreen';

jest.mock('../hooks/useMatchStatistics');
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({
  ...jest.requireActual('@/core/flags'),
  isMatchCompletedStatisticsEnabled: jest.fn(),
  getFlag: jest.fn(),
}));
jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('@/core/logger/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

const mockedUseMatchStatistics = useMatchStatistics as jest.MockedFunction<
  typeof useMatchStatistics
>;
const mockedTrack = track as jest.Mock;
const mockedIsEnabled = isMatchCompletedStatisticsEnabled as jest.Mock;
const mockedGetFlag = getFlag as jest.Mock;
const mockedLogger = logger as unknown as { info: jest.Mock; error: jest.Mock };

beforeEach(() => {
  mockedTrack.mockClear();
  mockedIsEnabled.mockReset();
  mockedGetFlag.mockReset();
  mockedLogger.info.mockClear();
  mockedLogger.error.mockClear();
  mockedUseMatchStatistics.mockReturnValue({
    data: [],
    stats: [],
    isLoading: false,
    isError: false,
    error: null,
    errorCode: null,
    refetch: jest.fn(),
    status: 'empty',
  } as unknown as ReturnType<typeof useMatchStatistics>);
  mockedGetFlag.mockImplementation((_key: string, fallback: unknown) => fallback);
});

describe('MatchStatisticsTabScreen', () => {
  it('renders empty state and tracks payload when feature flag is disabled', async () => {
    mockedIsEnabled.mockReturnValue(false);

    const { getByText } = render(<MatchStatisticsTabScreen fixtureId="fx-disabled" />);

    expect(getByText('Nessuna statistica disponibile')).toBeTruthy();
    expect(mockedUseMatchStatistics).toHaveBeenCalledWith('fx-disabled', { enabled: false });
    await waitFor(() =>
      expect(mockedTrack).toHaveBeenCalledWith(
        'Match.Completed.Statistics.Disabled',
        expect.objectContaining({
          fixtureId: 'fx-disabled',
          featureEnabled: expect.any(Boolean),
        }),
      ),
    );
  });

  it('shows error view and logs telemetry when the query errors', async () => {
    mockedIsEnabled.mockReturnValue(true);
    mockedUseMatchStatistics.mockReturnValue({
      data: [],
      stats: [],
      isLoading: false,
      isError: true,
      error: new Error('boom'),
      errorCode: 'fetch',
      refetch: jest.fn(),
      status: 'error',
    } as unknown as ReturnType<typeof useMatchStatistics>);

    const { getByText } = render(<MatchStatisticsTabScreen fixtureId="fx-error" />);

    expect(getByText('Si e verificato un errore')).toBeTruthy();
    await waitFor(() =>
      expect(mockedTrack).toHaveBeenCalledWith(
        'Match.Completed.Statistics.Error',
        expect.objectContaining({
          fixtureId: 'fx-error',
          code: 'fetch',
          message: 'boom',
        }),
      ),
    );
    expect(mockedLogger.error).toHaveBeenCalled();
  });

  it('shows retry action when the query errors', () => {
    const refetch = jest.fn();
    mockedIsEnabled.mockReturnValue(true);
    mockedUseMatchStatistics.mockReturnValue({
      data: [],
      stats: [],
      isLoading: false,
      isError: true,
      error: new Error('boom'),
      errorCode: 'fetch',
      refetch,
      status: 'error',
    } as unknown as ReturnType<typeof useMatchStatistics>);

    const { getByText, getByTestId } = render(<MatchStatisticsTabScreen fixtureId="fx-retry" />);

    expect(getByText('Si e verificato un errore')).toBeTruthy();
    expect(getByText('Riprova')).toBeTruthy();
    fireEvent.press(getByTestId('match-statistics-retry'));
    expect(refetch).toHaveBeenCalled();
  });

  it('falls back to empty state when enabled but without stats', () => {
    mockedIsEnabled.mockReturnValue(true);
    mockedUseMatchStatistics.mockReturnValue({
      data: [],
      stats: [],
      isLoading: false,
      isError: false,
      error: null,
      errorCode: null,
      refetch: jest.fn(),
      status: 'empty',
    } as unknown as ReturnType<typeof useMatchStatistics>);

    const { getByText } = render(<MatchStatisticsTabScreen fixtureId="fx-empty" />);

    expect(getByText('Nessuna statistica disponibile')).toBeTruthy();
    expect(mockedTrack).not.toHaveBeenCalledWith(
      'Match.Completed.Statistics.Rendered',
      expect.anything(),
    );
  });
});
