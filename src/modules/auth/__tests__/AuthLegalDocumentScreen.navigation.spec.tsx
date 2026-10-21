import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AuthLegalDocumentScreen } from '../components/AuthLegalDocumentScreen';

const mockBack = jest.fn();
const mockCanGoBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    canGoBack: mockCanGoBack,
    replace: mockReplace,
  }),
}));

describe('AuthLegalDocumentScreen navigation', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockCanGoBack.mockReset();
    mockReplace.mockReset();
  });

  it('uses the actual navigation history when available', () => {
    mockCanGoBack.mockReturnValue(true);
    const { getByTestId } = render(
      <AuthLegalDocumentScreen documentKey="privacy" fallbackHref="/auth/register" />,
    );

    fireEvent.press(getByTestId('auth.legal.back'));

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it.each(['/auth/register', '/homepage/account', '/homepage/home'] as const)(
    'uses %s as deterministic deep-link fallback without history',
    (fallbackHref) => {
      mockCanGoBack.mockReturnValue(false);
      const { getByTestId, unmount } = render(
        <AuthLegalDocumentScreen documentKey="privacy" fallbackHref={fallbackHref} />,
      );

      fireEvent.press(getByTestId('auth.legal.back'));

      expect(mockBack).not.toHaveBeenCalled();
      expect(mockReplace).toHaveBeenCalledWith(fallbackHref);
      unmount();
      mockReplace.mockClear();
    },
  );
});
