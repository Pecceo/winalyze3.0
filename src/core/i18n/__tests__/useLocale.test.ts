import { act, renderHook, waitFor } from '@testing-library/react-native';

import { setLocale, useLocale } from '../index';

describe('useLocale', () => {
  afterEach(async () => {
    await act(async () => {
      setLocale('it');
    });
  });

  it('updates reactively when the active locale changes', async () => {
    const { result } = renderHook(() => useLocale());

    expect(result.current).toBe('it');

    await act(async () => {
      setLocale('es');
    });

    await waitFor(() => {
      expect(result.current).toBe('es');
    });
  });
});
