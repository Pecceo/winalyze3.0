// File: src/modules/homepage/price/__tests__/unit/PriceScreen.spec.tsx
// Descrizione: Test di rendering e integrazione base della PriceScreen (unit-ish con mock query).

import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import * as flags from '@/core/flags';
import { baseTheme } from '@/core/theme/theme';

import { usePlans } from '../../hooks/usePlans';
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
      checkoutEnabled: false,
    },
  ]),
  trackOpened: jest.fn(),
  trackPlanSelected: jest.fn(),
  trackTimeOnPage: jest.fn(),
  trackScrollDepth: jest.fn(),
  trackCardImpression: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(() => effect(), [effect]);
  },
}));

jest.mock('@/core/flags', () => ({ isPriceEnabled: jest.fn(() => true) }));

jest.mock('../../i18n/register', () => ({
  hp: (k: string, d?: string) => d ?? k,
  hpList: (_k: string, d?: string[]) => d ?? [],
  registerHomepagePriceI18n: jest.fn(),
}));

jest.mock('../../hooks/usePlans', () => ({
  usePlans: jest.fn(),
}));

const mockUsePlans = usePlans as jest.MockedFunction<typeof usePlans>;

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
  beforeEach(() => {
    mockUsePlans.mockReturnValue({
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
          popular: false,
          checkoutEnabled: false,
        },
      ],
      loading: false,
      error: null,
      refetch: jest.fn(),
    });
  });

  it('renders title and plan', async () => {
    const { getByText } = render(<PriceScreen />, { wrapper });
    expect(getByText('Abbonamenti')).toBeTruthy();
    expect(getByText('Gli abbonamenti non sono disponibili in questa release.')).toBeTruthy();
    expect(getByText('Non disponibile')).toBeTruthy();
  });

  it('tracks selection when user taps a plan card', async () => {
    const { getByLabelText, getByText } = render(<PriceScreen />, { wrapper });
    expect(getByText('Abbonamenti')).toBeTruthy();
    const card = getByLabelText('Bronze. €4,99 /mese');
    fireEvent.press(card);
    expect(queries.trackPlanSelected).toHaveBeenCalledWith('bronze');
  });

  it('renders loading state', () => {
    mockUsePlans.mockReturnValue({
      data: [],
      loading: true,
      error: null,
      refetch: jest.fn(),
    });
    const { getByText } = render(<PriceScreen />, { wrapper });
    expect(getByText('Caricamento piani...')).toBeTruthy();
  });

  it('renders empty state', () => {
    mockUsePlans.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      refetch: jest.fn(),
    });
    const { getByText } = render(<PriceScreen />, { wrapper });
    expect(getByText('Nessun piano disponibile')).toBeTruthy();
  });

  it('renders error state and retries', () => {
    const refetch = jest.fn();
    mockUsePlans.mockReturnValue({
      data: [],
      loading: false,
      error: new Error('Boom'),
      refetch,
    });
    const { getByText } = render(<PriceScreen />, { wrapper });
    expect(getByText('Qualcosa è andato storto. Riprova più tardi.')).toBeTruthy();
    fireEvent.press(getByText('Riprova'));
    expect(refetch).toHaveBeenCalled();
  });

  it('tracks time on page on unmount', () => {
    const { unmount } = render(<PriceScreen />, { wrapper });
    unmount();
    expect(queries.trackTimeOnPage).toHaveBeenCalled();
  });

  it('mostra il messaggio di funzione disabilitata quando il flag è OFF', async () => {
    (flags.isPriceEnabled as unknown as jest.Mock).mockReturnValue(false);
    const { getByText } = render(<PriceScreen />, { wrapper });
    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
    // Reset
    (flags.isPriceEnabled as unknown as jest.Mock).mockReturnValue(true);
  });
});
