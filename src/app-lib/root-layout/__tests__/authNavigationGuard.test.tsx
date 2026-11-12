import { act, renderHook } from '@testing-library/react-native';

import { useAuthNavigationGuard } from '../useRootLayoutEffects';

const mockReplace = jest.fn();
let mockSegments: string[] = [];
const mockRouter = { replace: mockReplace };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useSegments: () => mockSegments,
}));
jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers();
  mockReplace.mockClear();
});
afterEach(() => jest.useRealTimers());

function visit(segments: string[], isSignedIn: boolean) {
  mockSegments = segments;
  renderHook(() => useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn }));
  act(() => jest.advanceTimersByTime(60));
}

it.each([
  ['legal', 'privacy'],
  ['legal', 'terms'],
  ['legal', 'responsible'],
  ['auth', 'legal', 'privacy'],
  ['auth', 'legal', 'terms'],
  ['auth', 'legal', 'gioco-responsabile'],
  ['auth', 'account-deleted'],
  ['auth', 'email-change'],
])('preserves public route %j for either session state', (...segments) => {
  visit(segments, false);
  visit(segments, true);
  expect(mockReplace).not.toHaveBeenCalled();
});

it.each([
  ['legal', 'unknown'],
  ['homepage', 'account'],
])('keeps %j protected', (...segments) => {
  visit(segments, false);
  expect(mockReplace).toHaveBeenCalledWith('/auth/login');
});

it('still leaves login after normal sign-in', () => {
  visit(['auth', 'login'], true);
  expect(mockReplace).toHaveBeenCalledWith('/homepage/');
});

it('cancels the old login redirect when deletion result becomes visible', () => {
  mockSegments = ['homepage', 'account'];
  const screen = renderHook(() =>
    useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn: false }),
  );
  mockSegments = ['auth', 'account-deleted'];
  screen.rerender({});
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).not.toHaveBeenCalled();
});

it('routes a confirmed deletion once despite session loss and Auth loading', () => {
  mockSegments = ['homepage', 'account'];
  const screen = renderHook<void, { state: 'idle' | 'cleaning' | 'ready'; loaded: boolean }>(
    ({ state, loaded }) =>
      useAuthNavigationGuard({
        isLoaded: loaded,
        isLoading: false,
        isSignedIn: false,
        deletionTransition: state,
      }),
    { initialProps: { state: 'idle', loaded: true } },
  );
  screen.rerender({ state: 'cleaning', loaded: true });
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).not.toHaveBeenCalled();
  screen.rerender({ state: 'ready', loaded: false });
  screen.rerender({ state: 'ready', loaded: true });
  mockSegments = ['auth', 'account-deleted'];
  screen.rerender({ state: 'idle', loaded: true });
  act(() => jest.runAllTimers());
  expect(mockReplace.mock.calls).toEqual([['/auth/account-deleted']]);
});
it('cancels redirects after unmount or session state changes', () => {
  mockSegments = ['homepage', 'account'];
  const screen = renderHook<void, { signedIn: boolean }>(
    ({ signedIn }) =>
      useAuthNavigationGuard({ isLoaded: true, isLoading: false, isSignedIn: signedIn }),
    { initialProps: { signedIn: false } },
  );
  screen.rerender({ signedIn: true });
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).not.toHaveBeenCalled();
  screen.unmount();
});

it.each([false, true])('preserves recovery for either signed-in state %s', (signedIn) => {
  mockSegments = ['auth', 'reset-password'];
  renderHook(() =>
    useAuthNavigationGuard({
      isLoaded: true,
      isLoading: false,
      isSignedIn: signedIn,
      passwordRecoveryActive: true,
    }),
  );
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).not.toHaveBeenCalled();
});

it('sends attempted Home access to recovery, never Home or Login', () => {
  mockSegments = ['homepage'];
  renderHook(() =>
    useAuthNavigationGuard({
      isLoaded: false,
      isLoading: false,
      isSignedIn: false,
      passwordRecoveryActive: true,
    }),
  );
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).toHaveBeenCalledWith('/auth/reset-password');
});

it('cancels a pending Home redirect when recovery starts', () => {
  mockSegments = ['auth', 'login'];
  const view = renderHook<void, { recovery: boolean }>(
    ({ recovery }) =>
      useAuthNavigationGuard({
        isLoaded: true,
        isLoading: false,
        isSignedIn: true,
        passwordRecoveryActive: recovery,
      }),
    { initialProps: { recovery: false } },
  );
  mockSegments = ['auth', 'reset-password'];
  view.rerender({ recovery: true });
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).not.toHaveBeenCalled();
});

it('preserves public legal access during recovery', () => {
  mockSegments = ['legal', 'privacy'];
  renderHook(() =>
    useAuthNavigationGuard({
      isLoaded: true,
      isLoading: false,
      isSignedIn: false,
      passwordRecoveryActive: true,
    }),
  );
  act(() => jest.advanceTimersByTime(60));
  expect(mockReplace).not.toHaveBeenCalled();
});
