// File: src/modules/homepage/price/__tests__/unit/PriceScreen.spec.tsx
// Descrizione: Test di rendering e integrazione base della PriceScreen (unit-ish con mock query).

/* eslint-disable @typescript-eslint/no-explicit-any */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@shopify/restyle';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import * as flags from '@/core/flags';

import { baseTheme } from '@/core/theme';
import { PriceScreen } from '../../screens/PriceScreen';
import * as queries from '../../services/queries';

jest.mock('../../services/queries', () => ({
  fetchPlans: jest.fn(async () => [
    {
      id: 'bronze',
      name: 'Bronze',
      price: '€4,99',
      period: '/mese',
      description: 'x',
      features: [],
      buttonText: 'Abbonati',
      color: '#C58A45',
      checkoutEnabled: true,
    },
  ]),
  trackOpened: jest.fn(),
  trackNavigateCheckout: jest.fn(),
  trackPlanSelected: jest.fn(),
  trackTimeOnPage: jest.fn(),
  trackScrollDepth: jest.fn(),
  trackCardImpression: jest.fn(),
}));

jest.mock('@/core/flags', () => ({ isPriceEnabled: jest.fn(() => true) }));

jest.mock('../../i18n/register', () => ({
  hp: (k: string, d?: string) => d ?? k,
  hpList: (_k: string, d?: string[]) => d ?? [],
  registerHomepagePriceI18n: jest.fn(),
}));

jest.mock('../../hooks/usePlans', () => ({
  usePlans: () => ({
    data: [
      {
        id: 'bronze',
        name: 'Bronze',
        price: '€4,99',
        period: '/mese',
        description: 'x',
        features: [],
        buttonText: 'Abbonati',
        color: '#fff',
        checkoutEnabled: true,
      },
    ],
    loading: false,
    error: null,
  }),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  const initialMetrics = {
    frame: { x: 0, y: 0, width: 320, height: 640 },
    insets: { top: 0, left: 0, right: 0, bottom: 0 },
  } as const;
  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <QueryClientProvider client={client}>
        <ThemeProvider theme={baseTheme}>{children}</ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

describe('PriceScreen', () => {
  it('renders title and plan', async () => {
    const { findByText, getByText } = render(<PriceScreen />, { wrapper });
    expect(await findByText('Abbonamenti')).toBeTruthy();
    expect(getByText('Abbonati')).toBeTruthy();
  });

  it('tracks selection when user taps a plan card', async () => {
    const { findByText, getByLabelText } = render(<PriceScreen />, { wrapper });
    expect(await findByText('Abbonamenti')).toBeTruthy();
    const card = getByLabelText('Bronze. €4,99 /mese');
    fireEvent.press(card);
    expect(queries.trackPlanSelected).toHaveBeenCalledWith('bronze');
  });

  it('mostra il messaggio di funzione disabilitata quando il flag è OFF', async () => {
    (flags.isPriceEnabled as unknown as jest.Mock).mockReturnValue(false);
    const { findByText } = render(<PriceScreen />, { wrapper });
    expect(await findByText('Funzione temporaneamente disabilitata')).toBeTruthy();
    // Reset
    (flags.isPriceEnabled as unknown as jest.Mock).mockReturnValue(true);
  });
});
