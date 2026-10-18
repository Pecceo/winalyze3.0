import { render } from '@testing-library/react-native';
import React from 'react';

import PlayerDetailLayout from '../_layout';

const mockGetPlayerHeaderReadModel = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Slot: () => null,
  useLocalSearchParams: () => ({ id: '42' }),
}));

jest.mock('@/core/supabase', () => ({ supabase: {} }));
jest.mock('@/modules/route-headers/services', () => ({
  getPlayerHeaderReadModel: (...args: unknown[]) => mockGetPlayerHeaderReadModel(...args),
}));
jest.mock('@/app-lib/player/i18n/register', () => ({
  pd: (_key: string, fallback: string) => fallback,
  registerPlayerDetailI18n: jest.fn(),
}));
jest.mock('@/app-lib/player/PlayerContext', () => ({
  PlayerProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock('@/app-lib/player/PlayerHeader', () => ({ PlayerHeader: () => null }));
jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({
    colors: {
      background: '#000000',
      danger: '#ff0000',
      info: '#00aaff',
      textMuted: '#888888',
      white: '#ffffff',
    },
    radius: { sm: 4 },
    spacing: { sm: 4, lg: 16 },
  }),
}));

describe('PlayerDetailLayout request lifecycle', () => {
  beforeEach(() => {
    mockGetPlayerHeaderReadModel.mockReset();
  });

  it('aborts the active request on unmount', () => {
    let requestSignal: AbortSignal | undefined;
    mockGetPlayerHeaderReadModel.mockImplementation((_playerId: number, signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise(() => undefined);
    });

    const { unmount } = render(<PlayerDetailLayout />);

    expect(requestSignal?.aborted).toBe(false);
    unmount();
    expect(requestSignal?.aborted).toBe(true);
  });
});
