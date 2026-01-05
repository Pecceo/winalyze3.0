// File: src/modules/homepage/account/__tests__/AccountScreen.logout.spec.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { AccountScreen } from '../screens/AccountScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    user: { id: 'u1', email: 't@t.t', birthDate: null, locale: 'it' },
    loading: false,
    updateProfile: jest.fn(),
    signOut: jest.fn(),
  }),
}));
jest.mock('../services/queries', () => ({
  useProfileQuery: () => ({
    data: { fullName: 'Test', email: 't@t.t' },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useLogout: () => ({ mutateAsync: jest.fn().mockResolvedValue(undefined) }),
}));

describe('AccountScreen - Logout', () => {
  it('renders and fires logout confirm flow', () => {
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    fireEvent.press(getByText(/Esci/));
    // Alert is native, here we just ensure handler is wired (no crash)
  });
});
