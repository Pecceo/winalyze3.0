jest.mock('../components/useUnsavedChanges', () => ({ useUnsavedChanges: jest.fn() }));
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { setLocale } from '@/core/i18n';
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
    act(() => setLocale('it'));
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

  it('retains the draft and does not show false success on storage failure', async () => {
    storage.setItem.mockRejectedValueOnce(new Error('storage unavailable'));
    const view = renderPreferences();
    await waitFor(() => expect(view.getByTestId('account.theme.system')).toBeChecked());

    fireEvent.press(view.getByTestId('account.theme.dark'));
    fireEvent.press(view.getByTestId('account.preferences.save'));

    await waitFor(() => expect(showToast).toHaveBeenCalled());
    expect(showToast).not.toHaveBeenCalledWith(COPY.preferencesSaved);
    await waitFor(() => expect(view.getByTestId('account.theme.dark')).toBeChecked());
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });
  it('keeps both drafts after a backend failure following theme persistence and locale preview', async () => {
    mockUpdateProfile.mockRejectedValueOnce(new Error('backend unavailable'));
    const view = renderPreferences();
    await waitFor(() => expect(view.getByTestId('account.theme.system')).toBeChecked());
    fireEvent.press(view.getByTestId('account.theme.dark'));
    fireEvent.press(view.getByTestId('account.language.open'));
    fireEvent.press(view.getByTestId('account.language.option.en'));
    fireEvent.press(view.getByTestId('account.preferences.save'));
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledWith({ locale: 'en' }));
    await waitFor(() => expect(storage.setItem).toHaveBeenLastCalledWith('theme.mode', 'system'));
    expect(view.getByTestId('account.theme.dark')).toBeChecked();
    expect(view.getByTestId('account.preferences.save')).not.toBeDisabled();
    mockUpdateProfile.mockResolvedValueOnce(undefined);
    fireEvent.press(view.getByTestId('account.preferences.save'));
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledTimes(2));
    expect(mockUpdateProfile).toHaveBeenLastCalledWith({ locale: 'en' });
  });
});
