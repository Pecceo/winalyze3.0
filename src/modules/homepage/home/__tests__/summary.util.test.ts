// File: src/modules/homepage/home/__tests__/summary.util.test.ts
// Descrizione: Test della util di riepilogo Home (summarizeLeagues: campionati + paesi distinti).

import { summarizeLeagues } from '../lib/summary';
import type { League } from '../types';

const mk = (id: string, country: string, country_id?: number): League =>
  ({ id, name: `L${id}`, country, country_id }) as unknown as League;

describe('summarizeLeagues', () => {
  it('conta i campionati visibili e i paesi distinti (case-insensitive)', () => {
    const leagues = [
      mk('1', 'Italy', 11),
      mk('2', 'Italy', 11),
      mk('3', 'England', 20),
      mk('4', 'Spain'),
      mk('5', 'spain'),
    ];
    const summary = summarizeLeagues(leagues);
    expect(summary.leaguesCount).toBe(5);
    expect(summary.countriesCount).toBe(3); // id:11, id:20, name:spain
  });

  it('gestisce la lista vuota', () => {
    expect(summarizeLeagues([])).toEqual({ leaguesCount: 0, countriesCount: 0 });
  });

  it('esclude i campionati nascosti dal conteggio', () => {
    const summary = summarizeLeagues([mk('1', 'Italy', 11), mk('1371', 'Europe', 99)]);
    expect(summary.leaguesCount).toBe(1);
    expect(summary.countriesCount).toBe(1);
  });
});
