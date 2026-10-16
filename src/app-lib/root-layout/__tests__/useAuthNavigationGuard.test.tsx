import { act, renderHook } from '@testing-library/react-native';

import { useAuthNavigationGuard } from '../useRootLayoutEffects';

const mockReplace = jest.fn();
const mockRouter = { replace: mockReplace };
let mockSegments = ['homepage'];
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useSegments: () => mockSegments,
}));
jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn() }));

describe('auth navigation redirect lifecycle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReplace.mockReset();
    mockSegments = ['homepage'];
  });
  afterEach(() => jest.useRealTimers());

  it('redirects a signed-out visitor after the navigation delay', () => {
    renderHook(() =>
      useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn: false }),
    );
    act(() => jest.advanceTimersByTime(50));
    expect(mockReplace).toHaveBeenCalledWith('/auth/login');
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('cancels a pending redirect on unmount', () => {
    const { unmount } = renderHook(() =>
      useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn: false }),
    );
    unmount();
    act(() => jest.advanceTimersByTime(50));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('cancels a stale redirect when authentication completes before the delay', () => {
    const { rerender } = renderHook(
      ({ isSignedIn }: { isSignedIn: boolean }) =>
        useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn }),
      { initialProps: { isSignedIn: false } },
    );
    rerender({ isSignedIn: true });
    act(() => jest.advanceTimersByTime(50));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('preserves recovery-route ownership if the route changes during the delay', () => {
    const { rerender } = renderHook(() =>
      useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn: false }),
    );
    mockSegments = ['auth', 'reset-password'];
    rerender({});
    act(() => jest.advanceTimersByTime(50));
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
