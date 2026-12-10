import { render } from '@testing-library/react-native';
import React from 'react';

import TeamIndexRedirect from '../../../../../app/team/[id]/index';

const mockRedirect = jest.fn((_props: unknown) => null);
let mockParams: Record<string, string> = { id: '7790', leagueId: '384', seasonId: '23746' };
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  Redirect: (props: unknown) => mockRedirect(props),
}));

it('preserves the historical context in the overview redirect', () => {
  render(<TeamIndexRedirect />);
  expect(mockRedirect).toHaveBeenCalledWith(
    expect.objectContaining({
      href: {
        pathname: '/team/[id]/overview',
        params: { id: '7790', leagueId: '384', seasonId: '23746' },
      },
    }),
  );
});

it('keeps an id-only redirect compatible', () => {
  mockParams = { id: '7790' };
  mockRedirect.mockClear();
  render(<TeamIndexRedirect />);
  expect(mockRedirect).toHaveBeenCalledWith(
    expect.objectContaining({
      href: {
        pathname: '/team/[id]/overview',
        params: { id: '7790' },
      },
    }),
  );
});
