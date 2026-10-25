import { act, renderHook } from '@testing-library/react-native';

import { searchAll } from '@/modules/homepage/home/services/search';

import { useSearch } from './useSearch';

jest.mock('@/modules/homepage/home/services/search', () => ({
  __esModule: true,
  searchAll: jest.fn(),
}));

const mockSearchAll = searchAll as jest.MockedFunction<typeof searchAll>;

describe('shared/search-bar useSearch', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('uses the unified home_search_entities adapter for team/player/referee results', async () => {
    mockSearchAll.mockResolvedValueOnce([
      { id: '9', name: 'Daniele Orsato', image: 'referee.png', type: 'referee' },
    ]);

    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('  Orsato  ');
    });

    expect(mockSearchAll).toHaveBeenCalledWith('Orsato');
    expect(result.current.searchResults).toEqual([
      { id: '9', name: 'Daniele Orsato', image: 'referee.png', type: 'referee' },
    ]);
    expect(result.current.searching).toBe(false);
  });

  it('does not call search for short inputs', async () => {
    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('ab');
    });

    expect(mockSearchAll).not.toHaveBeenCalled();
    expect(result.current.searchResults).toEqual([]);
  });

  it('keeps supported results when the unified search also returns leagues', async () => {
    mockSearchAll.mockResolvedValueOnce([
      { id: '8', name: 'Premier League', type: 'league' },
      { id: '9', name: 'Daniele Orsato', type: 'referee' },
    ]);

    const { result } = renderHook(() => useSearch());
    await act(async () => {
      await result.current.performSearch('Premier');
    });

    expect(result.current.searchResults).toEqual([
      { id: '9', name: 'Daniele Orsato', type: 'referee' },
    ]);
  });
});
