import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import * as ReactNative from 'react-native';
import { Text } from 'react-native';

import { ThemeModeProvider, useThemeMode } from '@/core/theme/mode';
import { AppThemeProvider } from '@/core/theme/provider';

type ThemeState = ReturnType<typeof useThemeMode>;

const storage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
let latestTheme: ThemeState | null = null;

function ThemeHarness() {
  latestTheme = useThemeMode();
  return (
    <Text testID="theme-state">
      {latestTheme.isReady ? `${latestTheme.mode}:${latestTheme.resolvedMode}` : 'loading'}
    </Text>
  );
}

describe('ThemeModeProvider persistence', () => {
  beforeEach(() => {
    latestTheme = null;
    storage.getItem.mockReset().mockResolvedValue(null);
    storage.setItem.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(['dark', 'light'] as const)('hydrates the previous %s value', async (storedMode) => {
    storage.getItem.mockResolvedValueOnce(storedMode);
    const { getByTestId } = render(
      <ThemeModeProvider>
        <ThemeHarness />
      </ThemeModeProvider>,
    );

    await waitFor(() =>
      expect(getByTestId('theme-state').props.children).toBe(`${storedMode}:${storedMode}`),
    );
  });

  it('does not render app content before the stored preference is hydrated', async () => {
    let resolveStored!: (value: string | null) => void;
    storage.getItem.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveStored = resolve;
        }),
    );
    const { queryByTestId } = render(
      <AppThemeProvider>
        <Text testID="app-content">ready</Text>
      </AppThemeProvider>,
    );

    expect(queryByTestId('app-content')).toBeNull();
    await act(async () => resolveStored('dark'));
    await waitFor(() => expect(queryByTestId('app-content')).not.toBeNull());
  });

  it('keeps the previous mode and rejects when persistence fails', async () => {
    storage.getItem.mockResolvedValueOnce('light');
    storage.setItem.mockRejectedValueOnce(new Error('storage unavailable'));
    const { getByTestId } = render(
      <ThemeModeProvider>
        <ThemeHarness />
      </ThemeModeProvider>,
    );
    await waitFor(() => expect(getByTestId('theme-state').props.children).toBe('light:light'));

    await act(async () => {
      await expect(latestTheme?.setMode('dark')).rejects.toThrow('storage unavailable');
    });

    expect(getByTestId('theme-state').props.children).toBe('light:light');
  });

  it('restores the persisted choice after a provider restart', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    let persisted: string | null = null;
    storage.getItem.mockImplementation(async () => persisted);
    storage.setItem.mockImplementation(async (_key, value) => {
      persisted = value;
    });
    const first = render(
      <ThemeModeProvider>
        <ThemeHarness />
      </ThemeModeProvider>,
    );
    await waitFor(() =>
      expect(first.getByTestId('theme-state').props.children).toBe('system:dark'),
    );

    await act(async () => latestTheme?.setMode('light'));
    await waitFor(() =>
      expect(first.getByTestId('theme-state').props.children).toBe('light:light'),
    );
    first.unmount();

    const second = render(
      <ThemeModeProvider>
        <ThemeHarness />
      </ThemeModeProvider>,
    );
    await waitFor(() =>
      expect(second.getByTestId('theme-state').props.children).toBe('light:light'),
    );
  });

  it('updates system mode when the operating-system color scheme changes', async () => {
    const scheme = jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    const view = render(
      <ThemeModeProvider>
        <ThemeHarness />
      </ThemeModeProvider>,
    );
    await waitFor(() =>
      expect(view.getByTestId('theme-state').props.children).toBe('system:light'),
    );

    scheme.mockReturnValue('dark');
    view.rerender(
      <ThemeModeProvider>
        <ThemeHarness />
      </ThemeModeProvider>,
    );

    await waitFor(() => expect(view.getByTestId('theme-state').props.children).toBe('system:dark'));
  });
});
