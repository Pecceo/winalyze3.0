import { renderHook } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { useUnsavedChanges } from '../components/useUnsavedChanges';
const mockDispatch = jest.fn();
const mockNavigate = jest.fn();
const mockNavigation = {
  dispatch: mockDispatch,
  getParent: () => ({
    getState: () => ({
      type: 'tab',
      index: 0,
      routes: [
        { key: 'account', name: 'account' },
        { key: 'home', name: 'home' },
      ],
    }),
    addListener: (_: string, listener: unknown) => {
      mockTabListener = listener as typeof mockTabListener;
      return jest.fn();
    },
    navigate: mockNavigate,
  }),
};
let mockRemove: ((options: { data: { action: object } }) => void) | undefined;
let mockTabListener: ((event: { target: string; preventDefault: () => void }) => void) | undefined;
jest.mock('expo-router', () => ({ useNavigation: () => mockNavigation }));
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (_: boolean, callback: typeof mockRemove) => {
    mockRemove = callback;
  },
}));
describe('unsaved changes navigation', () => {
  beforeEach(() => {
    mockTabListener = undefined;
    jest.clearAllMocks();
  });
  it('does not intercept a tab press without a draft', () => {
    renderHook(() => useUnsavedChanges(false));
    expect(mockTabListener).toBeUndefined();
  });
  it('cancels tab changes, then explicitly discards the draft before navigation', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const discard = jest.fn();
    const preventDefault = jest.fn();
    renderHook(() => useUnsavedChanges(true, discard));
    mockTabListener?.({ target: 'account', preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
    mockTabListener?.({ target: 'home', preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    alert.mock.calls[0][2]?.[1].onPress?.();
    expect(discard).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('home', undefined);
    alert.mockRestore();
  });
  it('replays a removed route only after explicit discard', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const discard = jest.fn();
    const action = { type: 'GO_BACK' };
    renderHook(() => useUnsavedChanges(true, discard));
    mockRemove?.({ data: { action } });
    expect(mockDispatch).not.toHaveBeenCalled();
    alert.mock.calls[0][2]?.[1].onPress?.();
    expect(discard).toHaveBeenCalledTimes(1);
    expect(mockDispatch).toHaveBeenCalledWith(action);
    alert.mockRestore();
  });
});
