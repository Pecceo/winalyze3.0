import { render } from '@testing-library/react-native';
import React from 'react';

import UnavailablePlayers from '../UnavailablePlayers';

const mockFrom = jest.fn();

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/core/supabase', () => ({
  supabase: { from: (...args: unknown[]) => mockFrom(...args) },
}));
jest.mock('@/shared/components/EventIcon', () => ({ EventIcon: () => null }));
jest.mock('@/shared/components/SafeImage', () => ({ Image: () => null }));

describe('UnavailablePlayers request lifecycle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockFrom.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('aborts the query and clears its timeout on unmount', () => {
    let requestSignal: AbortSignal | undefined;
    const abortSignal = jest.fn((signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise(() => undefined);
    });
    const eq = jest.fn(() => ({ abortSignal }));
    const select = jest.fn(() => ({ eq }));
    mockFrom.mockReturnValue({ select });

    const { unmount } = render(
      <UnavailablePlayers matchData={{ id: '10', home_team_id: '1', away_team_id: '2' }} />,
    );

    expect(requestSignal?.aborted).toBe(false);
    expect(jest.getTimerCount()).toBe(1);

    unmount();

    expect(requestSignal?.aborted).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });
});
