import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ProfileScreen } from '../screens/ProfileScreen';

const mockUpdateProfile = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() }),
}));

jest.mock('@/modules/auth/services/countries', () => ({
  useCountriesQuery: () => ({
    data: [{ id: 251, name: 'Italia', code: 'IT', flagImage: null }],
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
    data: {
      id: 'u1',
      username: 'Pecceo',
      email: 'utente@example.it',
      birthDate: '1990-01-01',
      countryId: 251,
    },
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
  beforeEach(() => mockUpdateProfile.mockReset().mockResolvedValue(undefined));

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
});
