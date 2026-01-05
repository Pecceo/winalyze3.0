import { track } from '@/core/analytics';
import type { SupabaseClientType } from '@/core/supabase';

import {
  fetchPlans,
  trackCardImpression,
  trackNavigateCheckout,
  trackOpened,
  trackPlanSelected,
  trackScrollDepth,
  trackTimeOnPage,
} from '../../services/queries';

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

jest.mock('@/core/logger/logger', () => ({
  logger: { warn: jest.fn(), error: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(() => null),
}));

jest.mock('@/src/core/i18n', () => ({
  getLocale: jest.fn(() => 'it'),
}));

describe('homepage/price queries', () => {
  beforeEach(() => {
    (track as jest.Mock).mockClear();
  });

  it('fetchPlans falls back to local list when supabase missing', async () => {
    const result = await fetchPlans();
    expect(result.length).toBeGreaterThan(0);
    expect(track).toHaveBeenCalledWith(
      'Price.Plans.Fetch.Success',
      expect.objectContaining({ source: 'local', count: expect.any(Number) }),
    );
  });

  it('fetchPlans adapts supabase rows', async () => {
    const client = {
      from: () => ({
        select: () =>
          Promise.resolve({
            data: [
              {
                id: 1,
                name: 'Plan A',
                description: 'Desc',
                features: ['One'],
                button_text: 'Go',
                popular: true,
                color: '#fff',
                checkout_enabled: false,
                price_cents: 990,
                currency: 'EUR',
                interval: 'year',
                rank: 1,
                price: '€9,90',
                period: '/anno',
              },
            ],
            error: null,
          }),
      }),
    } as unknown as SupabaseClientType;

    const result = await fetchPlans({ client });
    expect(result).toEqual([
      {
        id: '1',
        name: 'Plan A',
        description: 'Desc',
        features: ['One'],
        buttonText: 'Go',
        popular: true,
        color: '#fff',
        checkoutEnabled: false,
        price_cents: 990,
        currency: 'EUR',
        interval: 'year',
        rank: 1,
        price: '€9,90',
        period: '/anno',
      },
    ]);
  });

  it('fetchPlans falls back when supabase returns error', async () => {
    const client = {
      from: () => ({
        select: () =>
          Promise.resolve({
            data: null,
            error: { message: 'Boom', status: 400 },
          }),
      }),
    } as unknown as SupabaseClientType;

    const result = await fetchPlans({ client });

    expect(result.length).toBeGreaterThan(0);
    expect(track).toHaveBeenCalledWith(
      'Price.Plans.Fetch.Error',
      expect.objectContaining({ source: 'supabase', attempt: 1 }),
    );
    expect(track).toHaveBeenCalledWith(
      'Price.Plans.Fetch.Success',
      expect.objectContaining({ source: 'local', count: expect.any(Number) }),
    );
  });

  it('tracks analytics helpers', () => {
    trackOpened();
    trackNavigateCheckout('Gold');
    trackPlanSelected('Silver');
    trackCardImpression('Bronze');
    trackTimeOnPage(1234);
    trackScrollDepth(50);

    expect(track).toHaveBeenCalledWith(
      'Price.Opened',
      expect.objectContaining({ lang: 'it', device: 'ios' }),
    );
    expect(track).toHaveBeenCalledWith(
      'Price.Navigate.Checkout',
      expect.objectContaining({ plan: 'Gold' }),
    );
    expect(track).toHaveBeenCalledWith(
      'Price.Plan.Selected',
      expect.objectContaining({ plan: 'Silver' }),
    );
    expect(track).toHaveBeenCalledWith(
      'Price.Card.Impression',
      expect.objectContaining({ plan: 'Bronze' }),
    );
    expect(track).toHaveBeenCalledWith(
      'Price.TimeOnPage',
      expect.objectContaining({ ms: 1234 }),
    );
    expect(track).toHaveBeenCalledWith(
      'Price.Scroll.Depth',
      expect.objectContaining({ percent: 50 }),
    );
  });
});
