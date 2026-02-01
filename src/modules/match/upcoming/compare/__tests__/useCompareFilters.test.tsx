// File: src/modules/match/upcoming/compare/__tests__/useCompareFilters.test.tsx
// Descrizione: Test hook useCompareFilters.
// Responsabilità: Verificare default, setFilterMode e setFilter.

import { renderHook, act } from '@testing-library/react-native';

import { useCompareFilters } from '../hooks/useCompareFilters';

describe('useCompareFilters', () => {
  it('initializes with default and updates mode', () => {
    const { result } = renderHook(() =>
      useCompareFilters({ filterMode: { defaultValue: 'ultime5', options: ['tutte', 'ultime5'] } }),
    );

    expect(result.current.filters.filterMode).toBe('ultime5');

    act(() => {
      result.current.setFilterMode('tutte');
    });

    expect(result.current.filters.filterMode).toBe('tutte');
  });

  it('ignores invalid options and updates via setFilter', () => {
    const { result } = renderHook(() =>
      useCompareFilters({ filterMode: { defaultValue: 'tutte', options: ['tutte'] } }),
    );

    act(() => {
      result.current.setFilterMode('ultime10');
    });

    expect(result.current.filters.filterMode).toBe('tutte');

    act(() => {
      result.current.setFilter('filterMode', 'tutte');
    });

    expect(result.current.filters.filterMode).toBe('tutte');
  });

  it('falls back to first option when default is not included', () => {
    const { result } = renderHook(() =>
      useCompareFilters({
        filterMode: { defaultValue: 'ultime10', options: ['tutte', 'ultime5'] },
      }),
    );

    expect(result.current.filters.filterMode).toBe('tutte');
  });

  it('resets mode when options change and current mode is no longer allowed', () => {
    const { result, rerender } = renderHook(
      (props: Parameters<typeof useCompareFilters>[0]) => useCompareFilters(props),
      {
        initialProps: {
          filterMode: { defaultValue: 'ultime5', options: ['tutte', 'ultime5'] },
        },
      },
    );

    act(() => {
      result.current.setFilterMode('ultime5');
    });

    act(() => {
      rerender({ filterMode: { defaultValue: 'tutte', options: ['tutte'] } });
    });

    expect(result.current.filters.filterMode).toBe('tutte');
  });
});
