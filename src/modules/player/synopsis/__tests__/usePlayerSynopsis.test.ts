// File: src/modules/player/synopsis/__tests__/usePlayerSynopsis.test.ts
// Descrizione: Test di base per l'hook usePlayerSynopsis (solo shape e integrazione analytics/logger mocked).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({ logger: { error: jest.fn(), info: jest.fn() } }));

jest.mock('../services/getOverviewStats', () => ({
  getOverviewStats: jest.fn().mockResolvedValue({
    matches_played: 1,
    minutes_played_avg: 50,
    rating_avg: 6.5,
    total_goals: 1,
    total_assists: 0,
    total_yellow_cards: 0,
    total_red_cards: 0,
  }),
}));
jest.mock('../services/getDetailedStats', () => ({
  getDetailedStats: jest.fn().mockResolvedValue({}),
}));
jest.mock('../services/getGeneralStats', () => ({
  getGeneralStats: jest.fn().mockResolvedValue({
    matches_played: 10,
    minutes_played_avg: 60,
  }),
}));
jest.mock('../services/getSeasonStats', () => ({
  getSeasonStats: jest.fn().mockResolvedValue(null),
}));
jest.mock('../services/getSidelinedCount', () => ({
  getSidelinedCount: jest.fn().mockResolvedValue(0),
}));
jest.mock('../services/getSuperpowers', () => ({
  getSuperpowers: jest.fn().mockResolvedValue([]),
}));

jest.mock('../hooks/usePositionRatings', () => ({
  usePositionRatings: () => ({ data: [], isLoading: false, error: null }),
}));

import { usePlayerSynopsis } from '../hooks/usePlayerSynopsis';

describe('usePlayerSynopsis', () => {
  it('returns composed data without errors', async () => {
    const qc = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      createElement(QueryClientProvider, { client: qc }, children);
    const { result } = renderHook(() => usePlayerSynopsis('1'), { wrapper });
    await waitFor(() => {
      expect(result.current.overview).toBeDefined();
      expect(result.current.detailed).toBeDefined();
      expect(result.current.sidelined).toBeDefined();
      expect(result.current.ratings).toBeDefined();
      expect(result.current.superpowers).toBeDefined();
      expect(result.current.prosCons).toBeDefined();
    });
  });
});
