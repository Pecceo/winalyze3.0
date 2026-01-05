import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import React from 'react';

import * as Queries from '@/modules/homepage/account/services/queries';

import { COPY } from '../constants';
import { AccountScreen } from '../screens/AccountScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/modules/homepage/account/services/queries', () => ({
  useProfileQuery: jest.fn(),
  useLogout: () => ({ mutateAsync: jest.fn() }),
}));

describe('AccountScreen - UI states', () => {
  it('renders LoadingState when profile is loading', async () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({ isLoading: true });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    expect(getByText(COPY.loading)).toBeTruthy();
  });

  it('renders ErrorView when profile has error', async () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error('Boom'),
      refetch: jest.fn(),
    });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    expect(getByText(COPY.errorSubtitle)).toBeTruthy();
  });

  it('renders EmptyState when profile has no data', async () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: false,
      data: undefined,
      refetch: jest.fn(),
    });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    expect(getByText(COPY.emptyTitle)).toBeTruthy();
  });
});
