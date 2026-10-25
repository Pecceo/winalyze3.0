import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import MatchDetailLayout from '../_layout';

const mockGetMatchHeaderReadModel = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: mockBack },
  Slot: () => null,
  useLocalSearchParams: () => ({ id: '42' }),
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
});
