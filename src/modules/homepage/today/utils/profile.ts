// File: src/modules/homepage/today/utils/profile.ts
// Scopo: utilità per generare dataset sintetici e profilare il raggruppamento per lega.

import type { Match } from '../services/schemas';
import { groupBy } from '../utils/groupBy';

export function generateSyntheticMatches(nLeagues: number, perLeague: number): Match[] {
  const now = Date.now();
  const out: Match[] = [];
  for (let l = 0; l < nLeagues; l++) {
    const leagueId = `L${l + 1}`;
    for (let i = 0; i < perLeague; i++) {
      const id = `${leagueId}-M${i + 1}`;
      const ts = new Date(now + (i % 60) * 60_000).toISOString();
      out.push({
        id,
        date: ts,
        status: null,
        score_home: null,
        score_away: null,
        home_team: { id: `T${l + 1}H${i + 1}`, name: `Home ${i + 1}`, logo: null },
        away_team: { id: `T${l + 1}A${i + 1}`, name: `Away ${i + 1}`, logo: null },
        league: { id: leagueId, name: `League ${l + 1}`, logo: null },
      });
    }
  }
  return out;
}

export function profileGrouping(matches: Match[], iterations = 5) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let leagues = 0;
  for (let it = 0; it < iterations; it++) {
    const t0 = performance.now?.() ?? Date.now();
    const g = groupBy(matches, (m) => m.league?.id ?? 'unknown');
    const t1 = performance.now?.() ?? Date.now();
    const dt = t1 - t0;
    if (it === 0) leagues = Object.keys(g).length;
    min = Math.min(min, dt);
    max = Math.max(max, dt);
    sum += dt;
  }
  const avg = sum / iterations;
  return { size: matches.length, leagues, iters: iterations, msMin: min, msMax: max, msAvg: avg };
}
