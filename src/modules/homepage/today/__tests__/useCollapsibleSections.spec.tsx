import { act, renderHook } from '@testing-library/react-native';

import { useCollapsibleSections } from '../hooks/useCollapsibleSections';

describe('useCollapsibleSections', () => {
  test('toggles collapsed state for a section id', () => {
    const { result } = renderHook(() => useCollapsibleSections());

    expect(result.current.isCollapsed('L1')).toBe(false);

    act(() => {
      result.current.toggleSection('L1');
    });
    expect(result.current.isCollapsed('L1')).toBe(true);

    act(() => {
      result.current.toggleSection('L1');
    });
    expect(result.current.isCollapsed('L1')).toBe(false);
  });
});
