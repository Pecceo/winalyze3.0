import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useDeleteAccount, useUpdateProfile } from '../services/mutations';
import { accountKeys } from '../services/queryKeys';
import type { Profile } from '../services/schemas';

const mockUpdateProfile = jest.fn();
const mockDeleteAccount = jest.fn();

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    deleteAccount: mockDeleteAccount,
    updateProfile: mockUpdateProfile,
  }),
}));

const queryKey = accountKeys.profile('u1', 'profile-signature');
const initialProfile: Profile = {
  id: 'u1',
  username: 'Pecceo',
  email: 'utente@example.it',
  birthDate: '1990-01-01',
  countryId: 251,
  locale: 'it',
};

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  queryClient.setQueryData(queryKey, initialProfile);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, ...renderHook(() => useUpdateProfile(), { wrapper }) };
}

describe('useUpdateProfile optimistic state', () => {
  beforeEach(() => {
    mockDeleteAccount.mockReset();
    mockUpdateProfile.mockReset();
  });

  it('applies the mapped profile fields after a successful update', async () => {
    mockUpdateProfile.mockResolvedValue({
      username: 'ServerConfirmed',
      birthDate: '1990-01-01',
      countryId: 462,
      planId: 'bronze',
      locale: 'it',
    });
    const { queryClient, result } = setup();

    result.current.mutate({ username: 'Pecceo2', country_id: 462 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryData(queryKey)).toMatchObject({
      username: 'ServerConfirmed',
      countryId: 462,
    });
  });

  it('restores the previous cache snapshot when the server update fails', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('network'));
    const { queryClient, result } = setup();

    result.current.mutate({ username: 'Pecceo2' });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueryData(queryKey)).toEqual(initialProfile);
  });

  it('rejects date-of-birth payloads before they reach the APP-07 update path', async () => {
    const { queryClient, result } = setup();

    result.current.mutate({ birth_date: '2008-01-01' } as never);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(mockUpdateProfile).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(queryKey)).toEqual(initialProfile);
  });
});

describe('useDeleteAccount cleanup state', () => {
  beforeEach(() => mockDeleteAccount.mockReset());

  function setupDelete() {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    queryClient.setQueryData(queryKey, initialProfile);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return { queryClient, ...renderHook(() => useDeleteAccount(), { wrapper }) };
  }

  it('clears account queries after a confirmed server deletion', async () => {
    mockDeleteAccount.mockResolvedValue({
      deletedUserId: 'u1',
      confirmationEmailSent: false,
      confirmationEmailBlocked: 'mail_provider_missing',
    });
    const { queryClient, result } = setupDelete();

    result.current.mutate('ELIMINA');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueriesData({ queryKey: accountKeys.root })).toEqual([]);
  });

  it('clears personal queries but preserves the cleanup error after server deletion', async () => {
    mockDeleteAccount.mockRejectedValue(
      Object.assign(new Error('cleanup failed'), {
        code: 'delete_account_local_cleanup_failed',
        serverDeletionSucceeded: true,
      }),
    );
    const { queryClient, result } = setupDelete();

    result.current.mutate('ELIMINA');
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueriesData({ queryKey: accountKeys.root })).toEqual([]);
    expect(result.current.error).toEqual(
      expect.objectContaining({ code: 'delete_account_local_cleanup_failed' }),
    );
  });

  it('retains recoverable account state when server deletion itself fails', async () => {
    mockDeleteAccount.mockRejectedValue(new Error('network'));
    const { queryClient, result } = setupDelete();

    result.current.mutate('ELIMINA');
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueryData(queryKey)).toEqual(initialProfile);
  });
});
