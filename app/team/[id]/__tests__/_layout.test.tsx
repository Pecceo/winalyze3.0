import { render } from '@testing-library/react-native';
import React from 'react';

import TeamDetailLayout from '../_layout';

const mockGetTeamHeaderReadModel = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Slot: () => null,
  useLocalSearchParams: () => ({ id: '42' }),
}));

jest.mock('@/core/supabase', () => ({ supabase: {} }));
jest.mock('@/modules/route-headers/services', () => ({
  getTeamHeaderReadModel: (...args: unknown[]) => mockGetTeamHeaderReadModel(...args),
}));
jest.mock('@/app-lib/team/i18n/register', () => ({
  td: (_key: string, fallback: string) => fallback,
  registerTeamDetailI18n: jest.fn(),
}));
jest.mock('@/app-lib/team/TeamContext', () => ({
  TeamProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock('@/app-lib/team/TeamHeader', () => ({ TeamHeader: () => null }));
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

describe('TeamDetailLayout request lifecycle', () => {
  beforeEach(() => {
    mockGetTeamHeaderReadModel.mockReset();
  });

  it('aborts the active request on unmount', () => {
    let requestSignal: AbortSignal | undefined;
    mockGetTeamHeaderReadModel.mockImplementation((_teamId: number, signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise(() => undefined);
    });

    const { unmount } = render(<TeamDetailLayout />);

    expect(requestSignal?.aborted).toBe(false);
    unmount();
    expect(requestSignal?.aborted).toBe(true);
  });
});
