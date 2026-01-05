// File: src/modules/match/upcoming/combined-formations/__tests__/hooks.useCombinedFormations.test.ts
// Descrizione: Test per l'hook useCombinedFormations.
// Responsabilità: Verificare caricamento lineups ufficiali e derivazione formazioni.
// Utilizzo: Suite Jest del modulo combined-formations.

import { renderHook, waitFor } from '@testing-library/react-native';

import { useCombinedFormations } from '@/modules/match/upcoming/combined-formations/hooks/useCombinedFormations';
import {
  useCombinedLineupsQuery,
  usePlayerAggregatesQuery,
} from '@/modules/match/upcoming/combined-formations/services/queries';

jest.mock('@/modules/match/upcoming/combined-formations/services/queries', () => ({
  useCombinedLineupsQuery: jest.fn(),
  usePlayerAggregatesQuery: jest.fn(),
}));

describe('useCombinedFormations', () => {
  const mockLineups = useCombinedLineupsQuery as jest.Mock;
  const mockAgg = usePlayerAggregatesQuery as jest.Mock;
  const matchData = { id: 10, home_team_id: 'H', away_team_id: 'A' };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLineups.mockReturnValue({
      data: {
        normalized: {
          homePlayers: [
            { id: 1, name: 'H1', number: 1, photo: null, row: 1, col: 1, team_id: 'H' },
            { id: 2, name: 'H2', number: 2, photo: null, row: 2, col: 1, team_id: 'H' },
          ],
          awayPlayers: [
            { id: 3, name: 'A1', number: 1, photo: null, row: 1, col: 1, team_id: 'A' },
            { id: 4, name: 'A2', number: 2, photo: null, row: 2, col: 1, team_id: 'A' },
          ],
          homeFormation: '1',
          awayFormation: '1',
          isOfficial: true,
        },
        source: 'official',
        hasData: true,
      },
      isError: false,
      isPending: false,
    });
    mockAgg.mockReturnValue({ data: {}, isError: false, isPending: false });
  });

  test('loads official lineups and computes formations', async () => {
    const { result } = renderHook(() => useCombinedFormations({ matchData }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isOfficialLineup).toBe(true);
    expect(result.current.homePlayers.length).toBeGreaterThan(0);
    expect(result.current.awayPlayers.length).toBeGreaterThan(0);
    expect(typeof result.current.homeFormation).toBe('string');
    expect(typeof result.current.awayFormation).toBe('string');
  });
});
