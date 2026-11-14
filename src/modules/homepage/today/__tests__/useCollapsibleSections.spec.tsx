import { act, renderHook } from '@testing-library/react-native';

import { useCollapsibleSections } from '../hooks/useCollapsibleSections';

describe('useCollapsibleSections', () => {
  test('isolates days and filter overrides while respecting manual closures', () => {
    let day = 'A';
    let filter = 'all';
    const open = new Set(['favorite']);
    const { result, rerender } = renderHook(() => useCollapsibleSections(day, filter, open));
    expect(result.current.isCollapsed('other')).toBe(true);
    act(() => result.current.toggleSection('favorite'));
    filter = 'finished'; rerender({});
    expect(result.current.isCollapsed('favorite')).toBe(true);
    expect(result.current.isCollapsed('other')).toBe(false);
    act(() => result.current.toggleSection('other'));
    filter = 'all'; rerender({});
    expect(result.current.isCollapsed('other')).toBe(true);
    day = 'B'; rerender({});
    expect(result.current.isCollapsed('favorite')).toBe(false);
    day = 'A'; filter = 'finished'; rerender({});
    expect(result.current.isCollapsed('favorite')).toBe(true);
    expect(result.current.isCollapsed('other')).toBe(true);
  });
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
