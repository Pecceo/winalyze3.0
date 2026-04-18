import type { OddsRow } from '@/modules/leagues/quotes/services/schemas';

import { matchWinAiBookmakerQuotes } from '../services/bookmakers';
import type { WinAiValuebetRow } from '../services/schemas';

const row: WinAiValuebetRow = {
  id: '1',
  fixtureId: 100,
  leagueId: 10,
  marketId: 20,
  oddId: 999,
  marketKey: 'match_total_goals',
  selectionKey: 'over',
  total: 2.5,
  odd: 2.1,
  outcome: 'pending',
  createdAt: '2026-04-01T10:00:00.000Z',
  kickoffAt: '2026-04-01T12:00:00.000Z',
  fixtureLabel: 'Alpha vs Beta',
  homeTeam: 'Alpha',
  awayTeam: 'Beta',
  homeTeamLogo: null,
  awayTeamLogo: null,
  leagueName: 'Serie A',
  leagueLogo: null,
  marketLabel: 'Goal',
  calibrationRunId: 3,
  modelProbability: 0.7,
  expectedValue: 0.2,
  edge: 0.05,
  confidenceScore: 0.8,
};

const oddsRows: OddsRow[] = [
  {
    id: '999',
    fixture_id: '100',
    market_id: '20',
    bookmaker_id: '1',
    bookmaker_name: 'Book A',
    sort_order: 1,
    label: 'Over',
    name: 'Over',
    line: 2.5,
    probability: null,
    value: 2.2,
  },
  {
    id: '1000',
    fixture_id: '100',
    market_id: '20',
    bookmaker_id: '2',
    bookmaker_name: 'Book B',
    sort_order: 1,
    label: 'Over',
    name: 'Over',
    line: 2.5,
    probability: null,
    value: 2.15,
  },
  {
    id: '1001',
    fixture_id: '100',
    market_id: '20',
    bookmaker_id: '3',
    bookmaker_name: 'Book C',
    sort_order: 1,
    label: 'Under',
    name: 'Under',
    line: 2.5,
    probability: null,
    value: 1.8,
  },
  {
    id: '1002',
    fixture_id: '100',
    market_id: '20',
    bookmaker_id: '4',
    bookmaker_name: 'Book D',
    sort_order: 1,
    label: 'Over',
    name: 'Over',
    line: 3.5,
    probability: null,
    value: 2.6,
  },
];

describe('winai bookmaker matching', () => {
  it('prefers the canonical odd id signature before fallback matching', () => {
    const quotes = matchWinAiBookmakerQuotes(row, oddsRows);

    expect(quotes).toEqual([
      {
        id: '999',
        bookmakerId: '1',
        bookmakerName: 'Book A',
        line: 2.5,
        value: 2.2,
      },
      {
        id: '1000',
        bookmakerId: '2',
        bookmakerName: 'Book B',
        line: 2.5,
        value: 2.15,
      },
    ]);
  });

  it('falls back to selection and line when the canonical odd is missing', () => {
    const quotes = matchWinAiBookmakerQuotes(
      {
        ...row,
        oddId: 777,
      },
      oddsRows,
    );

    expect(quotes.map((quote) => quote.id)).toEqual(['999', '1000']);
  });
});
