import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { baseTheme } from '@/core/theme/theme';

import { WinAiScreen } from '../screens/WinAiScreen';

jest.mock('@/modules/homepage/shared/components/AppBackground', () => ({
  AppBackground: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../i18n/register', () => ({
  hw: (_key: string, fallback?: string) => fallback ?? _key,
  registerHomepageWinAiI18n: jest.fn(),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const initialMetrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 0, left: 0, right: 0, bottom: 0 },
  } as const;

  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider theme={baseTheme}>{children}</ThemeProvider>
    </SafeAreaProvider>
  );
}

describe('WinAiScreen', () => {
  it('renders the deploy-safe coming-soon signal instead of the unfinished workspace', () => {
    const { getByTestId, getByText, queryByTestId } = render(<WinAiScreen />, { wrapper });

    expect(getByTestId('screen.home.winai')).toBeTruthy();
    expect(getByTestId('winai-coming-soon-signal')).toBeTruthy();
    expect(getByText('Il vantaggio non si improvvisa.')).toBeTruthy();
    expect(getByText('Laboratorio attivo')).toBeTruthy();
    expect(queryByTestId('winai-scan-stage')).toBeNull();
    expect(queryByTestId('winai-tab-valuebets')).toBeNull();
  });
});
