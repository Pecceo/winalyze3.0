// File: src/modules/homepage/price/__tests__/unit/PlanCard.spec.tsx
// Descrizione: Test di interazione per il componente PlanCard.
// Responsabilità: Validare callback (onSelect/onCheckout) e rendering di base.

/* eslint-disable @typescript-eslint/no-explicit-any */
import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { PlanCard } from '../../components/PlanCard';

jest.mock('../../i18n/register', () => ({
  hp: (k: string, d?: string) => d ?? k,
  hpList: (_k: string, d?: string[]) => d ?? [],
  registerHomepagePriceI18n: jest.fn(),
}));

const plan = {
  id: 'gold',
  name: 'Gold',
  price: '€79.99',
  period: '/mese',
  description: 'Per i professionisti',
  features: ['X', 'Y'],
  buttonText: 'Scegli Gold',
  popular: true,
  color: '#FFD700',
  checkoutEnabled: true,
};

describe('PlanCard', () => {
  it('chiama onCheckout quando il CTA è visibile (selected + checkoutEnabled)', () => {
    const onSelect = jest.fn();
    const onCheckout = jest.fn();
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlanCard plan={plan as any} selected onSelect={onSelect} onCheckout={onCheckout} />
      </ThemeProvider>,
    );

    // CTA presente e cliccabile
    fireEvent.press(getByText('Abbonati'));
    expect(onCheckout).toHaveBeenCalledWith('Gold');
  });

  it('non chiama onCheckout quando checkoutEnabled è false (CTA disabilitato)', () => {
    const onSelect = jest.fn();
    const onCheckout = jest.fn();
    const planDisabled = { ...plan, checkoutEnabled: false } as any;
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlanCard plan={planDisabled} selected onSelect={onSelect} onCheckout={onCheckout} />
      </ThemeProvider>,
    );

    // Il bottone disabilitato è renderizzato ma non deve invocare onCheckout
    fireEvent.press(getByText('Non disponibile'));
    expect(onCheckout).not.toHaveBeenCalled();
  });

  it('mostra il badge "Più Popolare" quando popular=true', () => {
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlanCard
          plan={{ ...plan, popular: true } as any}
          selected={false}
          onSelect={jest.fn()}
          onCheckout={jest.fn()}
        />
      </ThemeProvider>,
    );
    expect(getByText('PIÙ POPOLARE')).toBeTruthy();
  });

  it('chiama onSelect quando si preme la card', () => {
    const onSelect = jest.fn();
    const onCheckout = jest.fn();
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlanCard plan={plan as any} selected={false} onSelect={onSelect} onCheckout={onCheckout} />
      </ThemeProvider>,
    );
    // Premo un testo interno (propaga al Touchable padre)
    fireEvent.press(getByText('Gold'));
    expect(onSelect).toHaveBeenCalledWith('gold');
    expect(onCheckout).not.toHaveBeenCalled();
  });
});
