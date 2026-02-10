// File: src/modules/match/upcoming/combined-formations/__tests__/hooks.usePredictions.test.ts
// Descrizione: Test unitari per hook usePredictions.
// Responsabilita: Verificare stato e invocazione generator/analytics.

import { act, renderHook } from '@testing-library/react-native';

import { track } from '@/core/analytics';

import { usePredictions } from '../../combined-formations/hooks/usePredictions';
import { generatePredictions } from '../../combined-formations/utils/predictions';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('../../combined-formations/utils/predictions', () => ({
  generatePredictions: jest.fn(),
}));

describe('usePredictions', () => {
  const trackMock = track as jest.Mock;
  const generatePredictionsMock = generatePredictions as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    generatePredictionsMock.mockReturnValue(['p1', 'p2']);
  });

  test('run sets states and stores generated predictions', async () => {
    const { result } = renderHook(() => usePredictions());

    expect(result.current.predictions).toEqual([]);
    expect(result.current.isGenerating).toBe(false);
    expect(result.current.hasRun).toBe(false);

    await act(async () => {
      await result.current.run(
        [{ id: 1, name: 'A', row: 2, col: 1, team_id: 'H' }],
        [{ id: 1, name: 'A', row: 2, col: 1, team_id: 'H' }],
        [{ id: 2, name: 'B', row: 2, col: 1, team_id: 'A' }],
        { home_team_id: 'H', away_team_id: 'A' },
        {},
        'FALLI_FATTI',
        false,
      );
    });

    expect(trackMock).toHaveBeenCalledWith(
      'Match.PreMatch.Combined.Predictions.Run',
      expect.objectContaining({ statType: 'FALLI_FATTI', isX90: false }),
    );
    expect(generatePredictionsMock).toHaveBeenCalled();
    expect(result.current.predictions).toEqual(['p1', 'p2']);
    expect(result.current.isGenerating).toBe(false);
    expect(result.current.hasRun).toBe(true);
  });

  test('run does not update state after unmount', async () => {
    const { result, unmount } = renderHook(() => usePredictions());
    const runRef = result.current.run;
    unmount();

    await act(async () => {
      await runRef([], [], [], { home_team_id: 'H', away_team_id: 'A' }, {}, 'CONTRASTI', true);
    });

    expect(generatePredictionsMock).not.toHaveBeenCalled();
    expect(trackMock).not.toHaveBeenCalled();
  });
});
