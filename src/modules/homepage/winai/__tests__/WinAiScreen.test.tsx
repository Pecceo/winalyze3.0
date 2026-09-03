import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { baseTheme } from '@/core/theme/theme';

import { WinAiScreen } from '../screens/WinAiScreen';

jest.mock('@/modules/homepage/shared/components/AppBackground', () => ({
  AppBackground: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

jest.mock('expo-linear-gradient', () => {
  const ReactLocal = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    LinearGradient: () =>
      ReactLocal.createElement(View, { testID: 'winai-coming-soon-signal-background' }),
  };
});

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

function collectTextInTree(node: unknown, text: string[] = []): string[] {
  if (typeof node === 'string') {
    text.push(node);
    return text;
  }
  if (Array.isArray(node)) {
    for (const child of node) collectTextInTree(child, text);
    return text;
  }
  if (node && typeof node === 'object' && 'children' in node) {
    collectTextInTree((node as { children?: unknown }).children, text);
  }
  return text;
}

describe('WinAiScreen', () => {
  it('renders the deploy-safe prelaunch signal without Lab or testing copy', () => {
    const { getByLabelText, getByTestId, getByText, queryByTestId, queryByText, toJSON } = render(
      <WinAiScreen />,
      { wrapper },
    );

    expect(getByTestId('screen.home.winai')).toBeTruthy();
    expect(getByTestId('winai-coming-soon-signal')).toBeTruthy();
    expect(getByLabelText('Segnale in calibrazione')).toBeTruthy();
    expect(queryByTestId('winai-coming-soon-signal-background')).toBeNull();
    expect(queryByText('WINALYZE / LAB 01')).toBeNull();
    expect(queryByText('Laboratorio attivo')).toBeNull();
    expect(queryByText('In test')).toBeNull();
    expect(getByText('Coming soon')).toBeTruthy();
    expect(getByText('Il vantaggio non si improvvisa.')).toBeTruthy();
    expect(queryByTestId('winai-scan-stage')).toBeNull();
    expect(queryByTestId('winai-tab-valuebets')).toBeNull();

    const textOrder = collectTextInTree(toJSON());
    expect(textOrder.indexOf('Coming soon')).toBeLessThan(
      textOrder.indexOf('Il vantaggio non si improvvisa.'),
    );
  });
});
