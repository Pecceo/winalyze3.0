import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ThemeModeProvider } from '@/core/theme/mode';

import { COPY } from '../constants';
import { PreferencesScreen } from '../screens/PreferencesScreen';
import { showToast } from '../utils/toast';

const storage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockUpdateProfile = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    replace: jest.fn(),
  }),
}));

jest.mock('../services/countries', () => ({
  useCountryFlagsQuery: () => ({ data: [], isLoading: false }),
}));

jest.mock('../services/mutations', () => ({
  useUpdateProfile: () => ({ isPending: false, mutateAsync: mockUpdateProfile }),
}));

jest.mock('../utils/toast', () => ({ showToast: jest.fn() }));

function renderPreferences() {
  return render(
    <ThemeModeProvider>
      <PreferencesScreen />
    </ThemeModeProvider>,
  );
}

describe('PreferencesScreen theme persistence', () => {
  beforeEach(() => {
    storage.getItem.mockReset().mockResolvedValue('system');
    storage.setItem.mockReset().mockResolvedValue(undefined);
    mockUpdateProfile.mockReset().mockResolvedValue(undefined);
  });

  it('reports success only after the theme preference is persisted', async () => {
    const view = renderPreferences();
    await waitFor(() => expect(view.getByTestId('account.theme.system')).toBeChecked());

    fireEvent.press(view.getByTestId('account.theme.dark'));
    fireEvent.press(view.getByTestId('account.preferences.save'));

    await waitFor(() => expect(storage.setItem).toHaveBeenCalledWith('theme.mode', 'dark'));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith(COPY.preferencesSaved));
  });

  it('restores the previous selection and does not show false success on storage failure', async () => {
    storage.setItem.mockRejectedValueOnce(new Error('storage unavailable'));
    const view = renderPreferences();
    await waitFor(() => expect(view.getByTestId('account.theme.system')).toBeChecked());

    fireEvent.press(view.getByTestId('account.theme.dark'));
    fireEvent.press(view.getByTestId('account.preferences.save'));

    await waitFor(() => expect(showToast).toHaveBeenCalled());
    expect(showToast).not.toHaveBeenCalledWith(COPY.preferencesSaved);
    await waitFor(() => expect(view.getByTestId('account.theme.system')).toBeChecked());
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });
});
