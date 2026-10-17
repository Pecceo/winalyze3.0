// File: src/modules/homepage/home/lib/summary.ts
// Descrizione: Derivazioni di riepilogo per la Home: numero campionati e paesi distinti.
// Responsabilità: Logica pura riusata dalla banda riepilogo dello screen.

import { filterVisibleLeagues } from '@/src/shared/utils/hiddenLeagues';

import type { League } from '../types';

export type LeaguesSummary = { leaguesCount: number; countriesCount: number };

// Chiave paese coerente con CountryLeaguesAccordion (country_id, poi country, poi unknown).
function countryKey(league: League): string {
  if (typeof league.country_id === 'number') return `id:${league.country_id}`;
  const country = (league.country ?? '').trim().toLowerCase();
  return country ? `name:${country}` : 'unknown';
}

export function summarizeLeagues(leagues: League[]): LeaguesSummary {
  const visible = filterVisibleLeagues(leagues);
  const countries = new Set<string>();
  for (const league of visible) countries.add(countryKey(league));
  return { leaguesCount: visible.length, countriesCount: countries.size };
}
