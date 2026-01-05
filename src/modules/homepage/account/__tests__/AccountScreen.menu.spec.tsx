// File: src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AccountScreen } from '../screens/AccountScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    user: { id: 'u1', email: 't@t.t', birthDate: null, locale: 'it' },
    loading: false,
    updateProfile: jest.fn(),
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

describe('AccountScreen - Menu interactions', () => {
  it('opens modals from menu items', async () => {
    const qc = new QueryClient();
    const { getByLabelText, findByPlaceholderText, getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );

    // Open Change Email
    fireEvent.press(getByLabelText('Cambia Email'));
    expect(await findByPlaceholderText('Nuova email')).toBeTruthy();

    // Close via X button in header
    // Not easily accessible without testID; skip closing.

    // Open Change Password
    fireEvent.press(getByLabelText('Cambia Password'));
    expect(await findByPlaceholderText('Nuova password')).toBeTruthy();

    // Open Backup Codes
    fireEvent.press(getByLabelText('Codici di Backup'));
    expect(getByText('Codici di backup')).toBeTruthy();
  });
});
