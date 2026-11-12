jest.mock('../components/useUnsavedChanges', () => ({ useUnsavedChanges: jest.fn() }));
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import React from 'react';

import { SECURITY_COPY } from '../constants/hardeningCopy';
import { ProfileScreen } from '../screens/ProfileScreen';
import { showToast } from '../utils/toast';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

const mockUpdateProfile = jest.fn();
let mockProfile = {
  id: 'u1',
  username: 'Pecceo',
  email: 'utente@example.it',
  birthDate: '1990-01-01',
  countryId: 251,
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() }),
}));

jest.mock('@/modules/auth/services/countries', () => ({
  useCountriesQuery: () => ({
    data: [{ id: 251, name: 'Italy', code: 'IT', flagImage: null }],
    isError: false,
    isLoading: false,
    refetch: jest.fn(),
  }),
}));

jest.mock('@/modules/auth/components/CountryPickerModal', () => ({
  CountryPickerModal: () => null,
}));

jest.mock('@/modules/auth/components/BirthDatePickerDialog', () => ({
  BirthDatePickerDialog: () => null,
}));

jest.mock('../services/queries', () => ({
  useProfileQuery: () => ({
    data: mockProfile,
    error: null,
    isError: false,
    isLoading: false,
    refetch: jest.fn(),
  }),
}));

jest.mock('../services/mutations', () => ({
  useUpdateProfile: () => ({ isPending: false, mutateAsync: mockUpdateProfile }),
}));

jest.mock('../utils/toast', () => ({ showToast: jest.fn() }));

describe('ProfileScreen', () => {
  beforeEach(() => {
    mockUpdateProfile.mockReset().mockResolvedValue(undefined);
    jest.mocked(Clipboard.setStringAsync).mockReset().mockResolvedValue(true);
    jest.mocked(showToast).mockClear();
    mockProfile = {
      id: 'u1',
      username: 'Pecceo',
      email: 'utente@example.it',
      birthDate: '1990-01-01',
      countryId: 251,
    };
  });

  it('shows support instructions and copies the address, reporting clipboard failures', async () => {
    const screen = render(<ProfileScreen />);
    fireEvent.press(screen.getByTestId('account.profile.correction'));
    expect(screen.getByText('support@winalyze.it')).toBeTruthy();
    expect(screen.getByText(SECURITY_COPY.supportHint)).toBeTruthy();
    fireEvent.press(screen.getByText(SECURITY_COPY.copySupport));
    await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalledWith('support@winalyze.it'));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith(SECURITY_COPY.copied));
    jest.mocked(Clipboard.setStringAsync).mockRejectedValueOnce(new Error('clipboard unavailable'));
    jest.mocked(showToast).mockClear();
    fireEvent.press(screen.getByText(SECURITY_COPY.copySupport));
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    expect(showToast).not.toHaveBeenCalledWith(SECURITY_COPY.copied);
  });

  it('saves only changed profile fields and enforces the username contract', async () => {
    const { getAllByTestId, getByTestId } = render(<ProfileScreen />);
    const username = getAllByTestId('account.profile.username')[0];

    fireEvent.changeText(username, 'x');
    expect(getByTestId('account.profile.save')).toBeDisabled();

    fireEvent.changeText(username, 'Pecceo2');
    fireEvent.press(getByTestId('account.profile.save'));

    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledWith({ username: 'Pecceo2' }));
  });

  it('shows date of birth as read-only and never includes it in an APP-07 update', async () => {
    const { getAllByTestId, getByTestId, getByText } = render(<ProfileScreen />);

    expect(getByTestId('account.profile.birthDate.readonly')).toBeDisabled();
    expect(getByText('01-01-1990')).toBeTruthy();

    fireEvent.changeText(getAllByTestId('account.profile.username')[0], 'Pecceo2');
    fireEvent.press(getByTestId('account.profile.save'));

    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledTimes(1));
    expect(mockUpdateProfile).toHaveBeenCalledWith({ username: 'Pecceo2' });
    expect(mockUpdateProfile.mock.calls[0]?.[0]).not.toHaveProperty('birth_date');
  });

  it('retains the edited username when the server save fails', async () => {
    mockUpdateProfile.mockRejectedValueOnce(new Error('network'));
    const screen = render(<ProfileScreen />);
    fireEvent.changeText(screen.getAllByTestId('account.profile.username')[0], 'RetryDraft');
    fireEvent.press(screen.getByTestId('account.profile.save'));
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledTimes(1));
    expect(screen.getAllByTestId('account.profile.username')[0].props.value).toBe('RetryDraft');
    expect(screen.getByTestId('account.profile.save')).not.toBeDisabled();
  });
  it('preserves dirty fields across a refetch with changed remote values', () => {
    const screen = render(<ProfileScreen />);
    fireEvent.changeText(screen.getAllByTestId('account.profile.username')[0], 'LocalDraft');
    mockProfile = { ...mockProfile, username: 'ServerChanged' };
    screen.rerender(<ProfileScreen />);
    expect(screen.getAllByTestId('account.profile.username')[0].props.value).toBe('LocalDraft');
    expect(screen.getByTestId('account.profile.save')).not.toBeDisabled();
  });
  it('resets the draft on identity change rather than showing another account edits', () => {
    const screen = render(<ProfileScreen />);
    fireEvent.changeText(screen.getAllByTestId('account.profile.username')[0], 'LocalDraft');
    mockProfile = { ...mockProfile, id: 'u2', username: 'OtherUser' };
    screen.rerender(<ProfileScreen />);
    expect(screen.getAllByTestId('account.profile.username')[0].props.value).toBe('OtherUser');
  });
  it('does not overwrite an untouched country when a concurrent refetch changes it', async () => {
    const screen = render(<ProfileScreen />);
    fireEvent.changeText(screen.getAllByTestId('account.profile.username')[0], 'LocalDraft');
    mockProfile = { ...mockProfile, countryId: 462 };
    screen.rerender(<ProfileScreen />);
    fireEvent.press(screen.getByTestId('account.profile.save'));
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledWith({ username: 'LocalDraft' }));
  });
});
