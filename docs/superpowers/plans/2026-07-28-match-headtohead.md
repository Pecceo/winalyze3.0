# Match Head-to-Head Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a `Testa a testa` tab for upcoming matches that shows how the fixture has resolved across seasons and which outcomes recur often enough to be worth showing, respecting the classic/statistics market family already chosen in the pre-match picker.

**Architecture:** A new module at `src/modules/match/upcoming/headtohead/` mirroring the existing `compare` module. All statistical logic lives in pure functions under `utils/` with no React, no network, and no Supabase imports — this is what makes the admission thresholds testable. Supabase access sits in `services/`, orchestration in a single hook, and `screens/PreMatchHeadToHeadScreen.tsx` picks between a classic and a statistics view exactly as `PreMatchCompareScreen` does today.

**Tech Stack:** Expo / React Native / TypeScript, TanStack Query, Supabase JS, Jest + React Native Testing Library, i18next.

**Design spec:** `docs/superpowers/specs/2026-07-28-match-headtohead-design.md` — read it before Task 1. The thresholds and weights below come from it and must not be changed without changing the spec.

## Global Constraints

- Module name is `headtohead` (one word, lowercase) everywhere in paths and module-runner keys. The user-facing Italian label is `Testa a testa`.
- Follow the repository file-header convention: every new file opens with `// File:`, `// Descrizione:`, `// Responsabilità:`, `// Utilizzo:` comment lines in Italian, as in `src/modules/match/upcoming/compare/services/getCompareStats.ts`.
- Never import another module's internals. Cross-module access goes through the barrel, `@/shared`, or `@/core`. No relative imports deeper than `../`.
- No inline styles with colour literals in components; read from `useAppTheme()`.
- Pure functions in `utils/` must not import React, `@tanstack/react-query`, or `@/core/supabase`. A test asserts this.
- Match-level xG does not exist (`expected_goals_*` is NULL on every row) and historical odds do not exist (`premium_odds` covers 38 fixtures). Neither may appear anywhere in this module.
- Engine thresholds, fixed: minimum 4 meetings; admission requires the dominance side and the delta's sign to agree — `p >= 0.75` with delta `>= +0.20`, or `p <= 0.25` with delta `<= -0.20`; display cap 4; clear-signal label at `n >= 5` and delta `>= 0.30`.
- Continuity weight is `w = 0.4 + 0.6 * c`, and `c` is neutral at `1` when lineup data is missing.
- Tests are colocated in `src/modules/match/upcoming/headtohead/__tests__/` and use the `.test.ts(x)` suffix.
- Do not use i18next plural-suffix keys (`*_one` / `*_other`). No JSON bundle in this repository uses them, so the behaviour is unproven here. Write one string per key.
- Theme tokens that exist and may be used: colours `background surface surfaceElevated surfaceAlt card textPrimary textSecondary textMuted accent accentSoft accentContrast matchBrand border borderStrong divider danger warning success info white black transparent`; `spacing.{xs,sm,md,lg,xl,xxl}`; `radius.{xs,sm,md,lg,xl,pill}`. There is no `surfaceMuted`.
- Verify with `npm run module:verify -- match-upcoming-headtohead` at the end of every task that touches the module.
- **Three things are defined once and imported, never re-implemented.** If a task has you writing a second copy of any of them, stop and import instead:
  - `buildStatline` in `utils/orient.ts` — the only place the twenty statistical fields are oriented into for/against. Used by `orientMeeting` (Task 2) and `orientBaselineMatch` (Task 5).
  - `STAT_COLUMNS` and `toStats` in `services/statColumns.ts` — the only declaration of which `match_statistics` columns we read and how they map to the domain type. Used by `getHeadToHeadMeetings` and `getBaselineMatches` (both Task 9).
  - `HeadToHeadView` in `views/HeadToHeadView.tsx` — the only place the block order lives. The two family views supply a family string, a testID, and their own extra blocks (Task 12).

---

## File Structure

**Created under `src/modules/match/upcoming/headtohead/`:**

| Path                                               | Responsibility                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------- |
| `types/domain.ts`                                  | Domain model: meetings, baseline matches, goals, orientation        |
| `types/constants.ts`                               | Constant/candidate result shapes emitted by the engine              |
| `constants/thresholds.ts`                          | The five engine numbers, in one place                               |
| `utils/orient.ts`                                  | `buildStatline` (shared field orientation) + `orientMeeting`        |
| `utils/continuity.ts`                              | Squad-continuity share and weight                                   |
| `utils/predicates.ts`                              | Binary predicate registry per market family                         |
| `utils/baseline.ts`                                | Baseline rate for a predicate from each side's last 10              |
| `utils/constantsEngine.ts`                         | Weighted rate, admission, ordering, cap, labels                     |
| `utils/goalTiming.ts`                              | First goal, who opens, goalless half time, six bands                |
| `utils/summary.ts`                                 | Balance, result timeline, streaks, venue split, repeated scorelines |
| `services/queryKeys.ts`                            | TanStack Query key factories                                        |
| `services/statColumns.ts`                          | The only declaration of match_statistics columns + mapper           |
| `services/getHeadToHeadMeetings.ts`                | Meetings + match statistics                                         |
| `services/getHeadToHeadGoals.ts`                   | Goal events for a set of fixture ids                                |
| `services/getSquadContinuity.ts`                   | Lineups for meetings + current squads                               |
| `services/getBaselineMatches.ts`                   | Last 10 home / last 10 away per side                                |
| `services/queries.ts`                              | TanStack Query hooks wrapping the four services                     |
| `hooks/useHeadToHead.ts`                           | Single orchestrator assembling `HeadToHeadModel`                    |
| `hooks/useHeadToHeadViewModel.ts`                  | Derived state shared by both views                                  |
| `components/*`                                     | Presentational only                                                 |
| `views/HeadToHeadView.tsx`                         | Shared shell: block order for both families                         |
| `views/ClassicHeadToHeadView.tsx`                  | Classic family: shell + goal timing + repeated scorelines           |
| `views/StatisticsHeadToHeadView.tsx`               | Statistics family composition                                       |
| `screens/PreMatchHeadToHeadScreen.tsx`             | Family selection + flag + edge states                               |
| `i18n/register.ts`, `i18n/it.json`, `i18n/en.json` | Namespace `match.prematch.headtohead`, helper `mh()`                |
| `index.ts`                                         | Public API barrel                                                   |

**Modified:**

| Path                                           | Change                                   |
| ---------------------------------------------- | ---------------------------------------- |
| `src/core/flags/index.ts`                      | Add `isMatchPreMatchHeadToHeadEnabled()` |
| `scripts/module-runner.js`                     | Add `match-upcoming-headtohead` entry    |
| `app/match/[id]/(tabs)/_layout.tsx`            | Register the tab screen                  |
| `app/match/[id]/(tabs)/headtohead.tsx`         | New thin tab route                       |
| `app/match/upcoming/[id]/headtohead/index.tsx` | New standalone route                     |

---

## Task 1: Module scaffolding, domain types, flag, i18n

**Files:**

- Create: `src/modules/match/upcoming/headtohead/types/domain.ts`
- Create: `src/modules/match/upcoming/headtohead/constants/thresholds.ts`
- Create: `src/modules/match/upcoming/headtohead/i18n/register.ts`
- Create: `src/modules/match/upcoming/headtohead/i18n/it.json`
- Create: `src/modules/match/upcoming/headtohead/i18n/en.json`
- Create: `src/modules/match/upcoming/headtohead/index.ts`
- Modify: `src/core/flags/index.ts:140`
- Modify: `scripts/module-runner.js:199`
- Test: `src/modules/match/upcoming/headtohead/__tests__/thresholds.test.ts`

**Interfaces:**

- Produces: `H2HMeeting`, `H2HMeetingStats`, `H2HGoal`, `H2HOrientation`, `BaselineMatch`, `HeadToHeadModel` types; `THRESHOLDS` constant; `mh(key, fallback)` translator; `isMatchPreMatchHeadToHeadEnabled()`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/thresholds.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/thresholds.test.ts
// Descrizione: Test delle soglie del motore delle costanti.
// Responsabilità: Bloccare modifiche accidentali ai valori approvati nella spec.
// Utilizzo: Regressione sulle costanti condivise dal modulo.

import { THRESHOLDS } from '../constants/thresholds';

describe('THRESHOLDS', () => {
  it('espone i valori approvati nella spec', () => {
    expect(THRESHOLDS.minMeetings).toBe(4);
    expect(THRESHOLDS.dominanceHigh).toBe(0.75);
    expect(THRESHOLDS.dominanceLow).toBe(0.25);
    expect(THRESHOLDS.minDelta).toBe(0.2);
    expect(THRESHOLDS.displayCap).toBe(4);
    expect(THRESHOLDS.clearSignalMinMeetings).toBe(5);
    expect(THRESHOLDS.clearSignalMinDelta).toBe(0.3);
    expect(THRESHOLDS.continuityFloor).toBe(0.4);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/thresholds.test.ts`
Expected: FAIL — `Cannot find module '../constants/thresholds'`

- [ ] **Step 3: Create the thresholds**

Create `src/modules/match/upcoming/headtohead/constants/thresholds.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/constants/thresholds.ts
// Descrizione: Soglie numeriche del motore delle costanti testa a testa.
// Responsabilità: Tenere in un solo punto i valori approvati nella spec di design.
// Utilizzo: Importato dal motore, dalla baseline e dai test di regressione.

export const THRESHOLDS = {
  /** Sfide minime perché un candidato sia valutabile. */
  minMeetings: 4,
  /** Un candidato è dominante sopra questa frequenza... */
  dominanceHigh: 0.75,
  /** ...oppure sotto questa. */
  dominanceLow: 0.25,
  /** Scarto minimo dalla baseline, in punti percentuali su scala 0..1. */
  minDelta: 0.2,
  /** Numero massimo di costanti mostrate. */
  displayCap: 4,
  /** Sfide minime per l'etichetta "segnale netto". */
  clearSignalMinMeetings: 5,
  /** Scarto minimo per l'etichetta "segnale netto". */
  clearSignalMinDelta: 0.3,
  /** Peso minimo di una sfida: w = continuityFloor + (1 - continuityFloor) * c */
  continuityFloor: 0.4,
} as const;

export type Thresholds = typeof THRESHOLDS;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/thresholds.test.ts`
Expected: PASS

- [ ] **Step 5: Create the domain types**

Create `src/modules/match/upcoming/headtohead/types/domain.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/types/domain.ts
// Descrizione: Modello di dominio del testa a testa pre-partita.
// Responsabilità: Descrivere sfide, baseline, gol e orientamento senza dipendenze esterne.
// Utilizzo: Consumato da utils puri, services e views del modulo.

/** Chi gioca in casa nella partita in arrivo. Orienta tutti i calcoli. */
export type H2HOrientation = {
  homeTeamId: number;
  awayTeamId: number;
};

/** Un gol, con il minuto e la squadra che lo ha segnato. */
export type H2HGoal = {
  minute: number;
  teamId: number;
  penalty: boolean;
};

/** Statistiche di una partita, sempre in ordine casa/trasferta della partita stessa. */
export type H2HMeetingStats = {
  possessionHome: number | null;
  possessionAway: number | null;
  cornersHome: number | null;
  cornersAway: number | null;
  shotsOnTargetHome: number | null;
  shotsOnTargetAway: number | null;
  foulsHome: number | null;
  foulsAway: number | null;
  yellowCardsHome: number | null;
  yellowCardsAway: number | null;
  redCardsHome: number | null;
  redCardsAway: number | null;
  bigChancesHome: number | null;
  bigChancesAway: number | null;
  dangerousAttacksHome: number | null;
  dangerousAttacksAway: number | null;
};

/** Una sfida diretta già giocata. */
export type H2HMeeting = {
  fixtureId: number;
  /** ISO 8601. */
  date: string;
  leagueId: number;
  leagueName: string | null;
  seasonName: string | null;
  homeTeamId: number;
  awayTeamId: number;
  scoreHome: number;
  scoreAway: number;
  htHome: number | null;
  htAway: number | null;
  /** null quando match_statistics non ha la riga. */
  stats: H2HMeetingStats | null;
  /** null quando gli eventi gol non sono disponibili per questa partita. */
  goals: H2HGoal[] | null;
  /** Quota 0..1 di giocatori ancora in rosa, media delle due squadre. null se formazioni assenti. */
  continuity: number | null;
};

/** Una partita della baseline: ultime 10 di una squadra nel ruolo che avrà nella partita in arrivo. */
export type BaselineMatch = {
  fixtureId: number;
  date: string;
  /** true se la squadra di riferimento giocava in casa. */
  teamWasHome: boolean;
  scoreHome: number;
  scoreAway: number;
  htHome: number | null;
  htAway: number | null;
  stats: H2HMeetingStats | null;
  goals: H2HGoal[] | null;
};

/** Il modello completo assemblato dall'hook di orchestrazione. */
export type HeadToHeadModel = {
  orientation: H2HOrientation;
  meetings: H2HMeeting[];
  /** Ultime 10 in casa della squadra che gioca in casa. */
  homeBaseline: BaselineMatch[];
  /** Ultime 10 in trasferta della squadra che gioca in trasferta. */
  awayBaseline: BaselineMatch[];
};
```

- [ ] **Step 6: Create the i18n bundle**

Create `src/modules/match/upcoming/headtohead/i18n/it.json`:

```json
{
  "disabled": "Testa a testa temporaneamente disabilitato",
  "loading": "Caricamento scontri diretti...",
  "error": {
    "generic": "Si è verificato un errore durante il caricamento degli scontri diretti",
    "timeout": "Timeout nel caricamento degli scontri diretti. Riprova più tardi."
  },
  "empty": {
    "firstMeeting": {
      "title": "Prima sfida tra queste squadre",
      "subtitle": "Non ci sono precedenti in archivio. Qui sotto trovi come arrivano le due squadre."
    }
  },
  "header": {
    "meetings": "{{count}} sfide",
    "seasons": "{{count}} stagioni",
    "venueAll": "Tutte",
    "venueThis": "Solo qui",
    "continuity": "Continuità rose"
  },
  "constants": {
    "title": "Le costanti",
    "denominator": "{{admitted}} andamenti netti su {{checked}} verificati",
    "none": "Nessun andamento abbastanza netto in queste sfide",
    "clearSignal": "Segnale netto",
    "unconfirmed": "Da confermare",
    "baseline": "forma attuale {{value}}%",
    "sampleTooSmall": "Servono almeno {{count}} sfide per cercare andamenti ricorrenti"
  },
  "averages": {
    "title": "Medie a confronto"
  },
  "timing": {
    "title": "Quando si sblocca",
    "firstGoal": "primo gol in media",
    "opener": "sblocca",
    "goallessHalfTime": "0-0 all'intervallo",
    "coverage": "calcolato su {{covered}} sfide su {{total}}"
  },
  "meetings": {
    "title": "Le sfide",
    "relevance": "rilevanza"
  },
  "scorelines": {
    "title": "Risultati ripetuti",
    "repeated": "{{score}} uscito {{count}} volte"
  }
}
```

Create `src/modules/match/upcoming/headtohead/i18n/en.json` with the same key tree and English strings:

```json
{
  "disabled": "Head-to-head temporarily disabled",
  "loading": "Loading head-to-head...",
  "error": {
    "generic": "Something went wrong while loading head-to-head data",
    "timeout": "Head-to-head data timed out. Try again later."
  },
  "empty": {
    "firstMeeting": {
      "title": "First meeting between these teams",
      "subtitle": "There are no prior meetings on record. Below is how both teams arrive."
    }
  },
  "header": {
    "meetings": "{{count}} meetings",
    "seasons": "{{count}} seasons",
    "venueAll": "All",
    "venueThis": "This ground",
    "continuity": "Squad continuity"
  },
  "constants": {
    "title": "The constants",
    "denominator": "{{admitted}} clear patterns out of {{checked}} checked",
    "none": "No pattern is clear enough across these meetings",
    "clearSignal": "Clear signal",
    "unconfirmed": "Unconfirmed",
    "baseline": "current form {{value}}%",
    "sampleTooSmall": "At least {{count}} meetings are needed to look for patterns"
  },
  "averages": {
    "title": "Averages compared"
  },
  "timing": {
    "title": "When it opens up",
    "firstGoal": "average first goal",
    "opener": "opens the scoring",
    "goallessHalfTime": "goalless at half time",
    "coverage": "computed on {{covered}} of {{total}} meetings"
  },
  "meetings": {
    "title": "The meetings",
    "relevance": "relevance"
  },
  "scorelines": {
    "title": "Repeated scorelines",
    "repeated": "{{score}} occurred {{count}} times"
  }
}
```

Create `src/modules/match/upcoming/headtohead/i18n/register.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/i18n/register.ts
// Descrizione: Registrazione bundle i18n del modulo Testa a testa pre-match.
// Responsabilità: Aggiungere namespace/risorse it/en e offrire helper di traduzione.
// Utilizzo: invocare registerMatchHeadToHeadI18n() all'avvio della screen; usare mh(...) per tradurre.
import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const MATCH_HEADTOHEAD_I18N_NAMESPACE = 'match.prematch.headtohead';

let registered = false;

export function registerMatchHeadToHeadI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', MATCH_HEADTOHEAD_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', MATCH_HEADTOHEAD_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function mh(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerMatchHeadToHeadI18n();
  return t(key, fallback, { ns: MATCH_HEADTOHEAD_I18N_NAMESPACE, ...(params ?? {}) });
}
```

- [ ] **Step 7: Add the feature flag**

In `src/core/flags/index.ts`, after `isMatchPreMatchClassicMarketsEnabled` (currently ending at line 140), append:

```ts
export function isMatchPreMatchHeadToHeadEnabled(): boolean {
  return isFeatureEnabled('match_prematch_head_to_head');
}
```

- [ ] **Step 8: Add the module-runner entry**

In `scripts/module-runner.js`, after the `'match-upcoming-officials'` block (currently ending at line 199), insert:

```js
  'match-upcoming-headtohead': {
    eslint: { args: ['src/modules/match/upcoming/headtohead/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/match/upcoming/headtohead/**/*', 'src/core/i18n/**/*'],
      {
        exclude: ['src/modules/match/upcoming/headtohead/__tests__/**', 'app/**'],
        compilerOptions: BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/match/upcoming/headtohead',
      testPathPattern: 'src/modules/match/upcoming/headtohead/__tests__',
      useTempDir: true,
    }),
  },
```

- [ ] **Step 9: Create the barrel**

Create `src/modules/match/upcoming/headtohead/index.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/index.ts
// Descrizione: Barrel del modulo Testa a testa pre-match.
// Responsabilità: Esporre la public API verso app/ e altri moduli.
// Utilizzo: Importare da '@/modules/match/upcoming/headtohead'.
export { THRESHOLDS } from './constants/thresholds';
export type {
  BaselineMatch,
  H2HGoal,
  H2HMeeting,
  H2HMeetingStats,
  H2HOrientation,
  HeadToHeadModel,
} from './types/domain';
```

- [ ] **Step 10: Verify the module**

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: lint, typecheck and the single thresholds test all pass.

- [ ] **Step 11: Commit**

```bash
git add src/modules/match/upcoming/headtohead src/core/flags/index.ts scripts/module-runner.js
git commit -m "feat(headtohead): scaffold module, domain types, flag and i18n"
```

---

## Task 2: Orientation normaliser

Meetings store scores in their own home/away order, which flips between the two legs. Every predicate downstream needs the data expressed from the point of view of the upcoming fixture instead.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/orient.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/orient.test.ts`

**Interfaces:**

- Consumes: `H2HMeeting`, `H2HOrientation`, `H2HMeetingStats`, `H2HGoal` from `types/domain`.
- Produces: types `OrientedGoal`, `OrientedStatline`, `OrientedMeeting` (an intersection of `OrientedStatline` with the meeting-only fields), `StatlineSource`; functions `buildStatline(source: StatlineSource): OrientedStatline` and `orientMeeting(meeting: H2HMeeting, orientation: H2HOrientation): OrientedMeeting`.
- `buildStatline` is the **only** place the twenty statistical fields get oriented. Task 5's `orientBaselineMatch` calls it too, so adding a statistic later means touching one function. Do not inline a second copy of this mapping anywhere.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/orient.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/orient.test.ts
// Descrizione: Test della normalizzazione di una sfida sull'orientamento della partita in arrivo.
// Responsabilità: Garantire che i valori si invertano quando la sfida era giocata a campi invertiti.
// Utilizzo: Regressione sulla utility orient.

import type { H2HMeeting, H2HOrientation } from '../types/domain';
import { buildStatline, orientMeeting } from '../utils/orient';

const ORIENTATION: H2HOrientation = { homeTeamId: 10, awayTeamId: 20 };

const baseMeeting: H2HMeeting = {
  fixtureId: 1,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: 10,
  awayTeamId: 20,
  scoreHome: 3,
  scoreAway: 1,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
  continuity: null,
};

describe('orientMeeting()', () => {
  it('lascia i valori invariati quando i campi coincidono', () => {
    const result = orientMeeting(baseMeeting, ORIENTATION);
    expect(result.goalsFor).toBe(3);
    expect(result.goalsAgainst).toBe(1);
    expect(result.playedAtUpcomingVenue).toBe(true);
  });

  it('inverte i valori quando la sfida era a campi invertiti', () => {
    const away: H2HMeeting = {
      ...baseMeeting,
      fixtureId: 2,
      homeTeamId: 20,
      awayTeamId: 10,
      scoreHome: 0,
      scoreAway: 2,
      htHome: 1,
      htAway: 0,
    };
    const result = orientMeeting(away, ORIENTATION);
    expect(result.goalsFor).toBe(2);
    expect(result.goalsAgainst).toBe(0);
    expect(result.htFor).toBe(0);
    expect(result.htAgainst).toBe(1);
    expect(result.playedAtUpcomingVenue).toBe(false);
  });

  it('inverte anche le statistiche', () => {
    const away: H2HMeeting = {
      ...baseMeeting,
      homeTeamId: 20,
      awayTeamId: 10,
      stats: {
        possessionHome: 30,
        possessionAway: 70,
        cornersHome: 2,
        cornersAway: 9,
        shotsOnTargetHome: 1,
        shotsOnTargetAway: 7,
        foulsHome: 14,
        foulsAway: 8,
        yellowCardsHome: 3,
        yellowCardsAway: 1,
        redCardsHome: 0,
        redCardsAway: 0,
        bigChancesHome: 1,
        bigChancesAway: 5,
        dangerousAttacksHome: 40,
        dangerousAttacksAway: 70,
      },
    };
    const result = orientMeeting(away, ORIENTATION);
    expect(result.possessionFor).toBe(70);
    expect(result.cornersFor).toBe(9);
    expect(result.cornersAgainst).toBe(2);
    expect(result.yellowCardsFor).toBe(1);
  });

  it('propaga null quando le statistiche mancano', () => {
    const result = orientMeeting(baseMeeting, ORIENTATION);
    expect(result.possessionFor).toBeNull();
    expect(result.cornersTotal).toBeNull();
  });

  it('calcola i totali di partita indipendenti dall orientamento', () => {
    const result = orientMeeting(baseMeeting, ORIENTATION);
    expect(result.goalsTotal).toBe(4);
    expect(result.htGoalsTotal).toBe(0);
  });

  it('attribuisce i gol alla squadra indicata da forTeamId', () => {
    const withGoals: H2HMeeting = {
      ...baseMeeting,
      goals: [
        { minute: 10, teamId: 10, penalty: false },
        { minute: 20, teamId: 20, penalty: true },
      ],
    };
    const result = orientMeeting(withGoals, ORIENTATION);
    expect(result.goals?.map((goal) => goal.isFor)).toEqual([true, false]);
  });
});

describe('buildStatline()', () => {
  it('attribuisce ogni gol alla squadra di riferimento quando forTeamId e null', () => {
    const result = buildStatline({
      wasHome: false,
      scoreHome: 1,
      scoreAway: 2,
      htHome: null,
      htAway: null,
      stats: null,
      goals: [
        { minute: 10, teamId: 99, penalty: false },
        { minute: 20, teamId: 77, penalty: false },
      ],
      forTeamId: null,
    });
    expect(result.goalsFor).toBe(2);
    expect(result.goals?.every((goal) => goal.isFor)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/orient.test.ts`
Expected: FAIL — `Cannot find module '../utils/orient'`

- [ ] **Step 3: Write the implementation**

Create `src/modules/match/upcoming/headtohead/utils/orient.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/orient.ts
// Descrizione: Normalizza una sfida diretta sull'orientamento della partita in arrivo.
// Responsabilità: Esprimere gol e statistiche come "for/against" rispetto alla squadra di casa in arrivo.
// Utilizzo: Chiamato dai predicati e dalle utility di sintesi prima di ogni calcolo.

import type { H2HGoal, H2HMeeting, H2HOrientation } from '../types/domain';

export type OrientedGoal = {
  minute: number;
  /** true se segnato dalla squadra di riferimento. */
  isFor: boolean;
  penalty: boolean;
};

/**
 * Statistiche di una partita espresse come for/against rispetto a una squadra di riferimento.
 * Condivisa fra sfide dirette e partite di baseline: entrambe la costruiscono con buildStatline.
 */
export type OrientedStatline = {
  goalsFor: number;
  goalsAgainst: number;
  goalsTotal: number;
  htFor: number | null;
  htAgainst: number | null;
  htGoalsTotal: number | null;
  possessionFor: number | null;
  possessionAgainst: number | null;
  cornersFor: number | null;
  cornersAgainst: number | null;
  cornersTotal: number | null;
  shotsOnTargetFor: number | null;
  shotsOnTargetAgainst: number | null;
  foulsFor: number | null;
  foulsAgainst: number | null;
  foulsTotal: number | null;
  yellowCardsFor: number | null;
  yellowCardsAgainst: number | null;
  cardsTotal: number | null;
  redCardsTotal: number | null;
  bigChancesFor: number | null;
  bigChancesAgainst: number | null;
  goals: OrientedGoal[] | null;
};

export type OrientedMeeting = OrientedStatline & {
  fixtureId: number;
  date: string;
  leagueName: string | null;
  seasonName: string | null;
  /** true se la sfida era giocata nello stesso stadio della partita in arrivo. */
  playedAtUpcomingVenue: boolean;
  continuity: number | null;
};

/** Input minimo per costruire una statline. forTeamId null attribuisce ogni gol alla squadra di riferimento. */
export type StatlineSource = {
  /** true se la squadra di riferimento giocava in casa in quella partita. */
  wasHome: boolean;
  scoreHome: number;
  scoreAway: number;
  htHome: number | null;
  htAway: number | null;
  stats: H2HMeetingStats | null;
  goals: H2HGoal[] | null;
  forTeamId: number | null;
};

const sum = (a: number | null, b: number | null): number | null =>
  a === null || b === null ? null : a + b;

/**
 * Unico punto in cui i venti campi statistici vengono orientati.
 * Aggiungere una statistica significa toccare solo questa funzione.
 */
export function buildStatline(source: StatlineSource): OrientedStatline {
  const { wasHome, stats } = source;
  const pick = (home: number | null, away: number | null): number | null => (wasHome ? home : away);
  const pickOther = (home: number | null, away: number | null): number | null =>
    wasHome ? away : home;

  return {
    goalsFor: wasHome ? source.scoreHome : source.scoreAway,
    goalsAgainst: wasHome ? source.scoreAway : source.scoreHome,
    goalsTotal: source.scoreHome + source.scoreAway,
    htFor: wasHome ? source.htHome : source.htAway,
    htAgainst: wasHome ? source.htAway : source.htHome,
    htGoalsTotal: sum(source.htHome, source.htAway),
    possessionFor: pick(stats?.possessionHome ?? null, stats?.possessionAway ?? null),
    possessionAgainst: pickOther(stats?.possessionHome ?? null, stats?.possessionAway ?? null),
    cornersFor: pick(stats?.cornersHome ?? null, stats?.cornersAway ?? null),
    cornersAgainst: pickOther(stats?.cornersHome ?? null, stats?.cornersAway ?? null),
    cornersTotal: sum(stats?.cornersHome ?? null, stats?.cornersAway ?? null),
    shotsOnTargetFor: pick(stats?.shotsOnTargetHome ?? null, stats?.shotsOnTargetAway ?? null),
    shotsOnTargetAgainst: pickOther(
      stats?.shotsOnTargetHome ?? null,
      stats?.shotsOnTargetAway ?? null,
    ),
    foulsFor: pick(stats?.foulsHome ?? null, stats?.foulsAway ?? null),
    foulsAgainst: pickOther(stats?.foulsHome ?? null, stats?.foulsAway ?? null),
    foulsTotal: sum(stats?.foulsHome ?? null, stats?.foulsAway ?? null),
    yellowCardsFor: pick(stats?.yellowCardsHome ?? null, stats?.yellowCardsAway ?? null),
    yellowCardsAgainst: pickOther(stats?.yellowCardsHome ?? null, stats?.yellowCardsAway ?? null),
    cardsTotal: sum(stats?.yellowCardsHome ?? null, stats?.yellowCardsAway ?? null),
    redCardsTotal: sum(stats?.redCardsHome ?? null, stats?.redCardsAway ?? null),
    bigChancesFor: pick(stats?.bigChancesHome ?? null, stats?.bigChancesAway ?? null),
    bigChancesAgainst: pickOther(stats?.bigChancesHome ?? null, stats?.bigChancesAway ?? null),
    goals:
      source.goals === null
        ? null
        : source.goals.map((goal) => ({
            minute: goal.minute,
            isFor: source.forTeamId === null ? true : goal.teamId === source.forTeamId,
            penalty: goal.penalty,
          })),
  };
}

export function orientMeeting(meeting: H2HMeeting, orientation: H2HOrientation): OrientedMeeting {
  const wasHome = meeting.homeTeamId === orientation.homeTeamId;

  return {
    ...buildStatline({
      wasHome,
      scoreHome: meeting.scoreHome,
      scoreAway: meeting.scoreAway,
      htHome: meeting.htHome,
      htAway: meeting.htAway,
      stats: meeting.stats,
      goals: meeting.goals,
      forTeamId: orientation.homeTeamId,
    }),
    fixtureId: meeting.fixtureId,
    date: meeting.date,
    leagueName: meeting.leagueName,
    seasonName: meeting.seasonName,
    playedAtUpcomingVenue: wasHome,
    continuity: meeting.continuity,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/orient.test.ts`
Expected: PASS, 7 tests

- [ ] **Step 5: Commit**

```bash
git add src/modules/match/upcoming/headtohead/utils/orient.ts src/modules/match/upcoming/headtohead/__tests__/orient.test.ts
git commit -m "feat(headtohead): orient meetings to the upcoming fixture"
```

---

## Task 3: Squad continuity weight

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/continuity.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts`

**Interfaces:**

- Consumes: `THRESHOLDS` from `constants/thresholds`.
- Produces: `meetingContinuity(homeStillIn, homeFielded, awayStillIn, awayFielded): number | null`, `continuityWeight(c: number | null): number`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts
// Descrizione: Test del calcolo di continuità rosa e del peso derivato.
// Responsabilità: Verificare media delle due squadre, neutralità sui dati mancanti e formula del peso.
// Utilizzo: Regressione sulla utility continuity.

import { continuityWeight, meetingContinuity } from '../utils/continuity';

describe('meetingContinuity()', () => {
  it('media le quote delle due squadre', () => {
    expect(meetingContinuity(15, 22, 3, 20)).toBeCloseTo(0.416, 3);
  });

  it('restituisce 1 quando entrambe le rose sono intatte', () => {
    expect(meetingContinuity(22, 22, 19, 19)).toBe(1);
  });

  it('restituisce null quando mancano le formazioni di entrambe', () => {
    expect(meetingContinuity(0, 0, 0, 0)).toBeNull();
  });

  it('usa la sola squadra disponibile quando manca l altra', () => {
    expect(meetingContinuity(11, 22, 0, 0)).toBe(0.5);
  });
});

describe('continuityWeight()', () => {
  it('applica w = 0.4 + 0.6 * c', () => {
    expect(continuityWeight(1)).toBeCloseTo(1, 6);
    expect(continuityWeight(0)).toBeCloseTo(0.4, 6);
    expect(continuityWeight(0.5)).toBeCloseTo(0.7, 6);
  });

  it('è neutro a 1 quando la continuità è sconosciuta', () => {
    expect(continuityWeight(null)).toBe(1);
  });

  it('satura fuori dall intervallo 0..1', () => {
    expect(continuityWeight(1.4)).toBe(1);
    expect(continuityWeight(-0.2)).toBeCloseTo(0.4, 6);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts`
Expected: FAIL — `Cannot find module '../utils/continuity'`

- [ ] **Step 3: Write the implementation**

Create `src/modules/match/upcoming/headtohead/utils/continuity.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/continuity.ts
// Descrizione: Continuità di rosa di una sfida e peso che ne deriva.
// Responsabilità: Misurare quanto una sfida è ancora rappresentativa e non penalizzare i dati mancanti.
// Utilizzo: Usato dal motore delle costanti per pesare ogni sfida.

import { THRESHOLDS } from '../constants/thresholds';

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Quota media di giocatori ancora in rosa nelle due squadre.
 * Un fielded a 0 significa formazione non disponibile: quella squadra viene ignorata.
 * Se mancano entrambe restituisce null, che a valle diventa peso neutro.
 */
export function meetingContinuity(
  homeStillIn: number,
  homeFielded: number,
  awayStillIn: number,
  awayFielded: number,
): number | null {
  const shares: number[] = [];
  if (homeFielded > 0) shares.push(clamp01(homeStillIn / homeFielded));
  if (awayFielded > 0) shares.push(clamp01(awayStillIn / awayFielded));
  if (shares.length === 0) return null;
  return shares.reduce((acc, share) => acc + share, 0) / shares.length;
}

/**
 * Peso di una sfida: w = 0.4 + 0.6 * c.
 * Una sfida vecchia viene attenuata, mai azzerata. Continuità ignota significa peso pieno.
 */
export function continuityWeight(continuity: number | null): number {
  if (continuity === null) return 1;
  const floor = THRESHOLDS.continuityFloor;
  return floor + (1 - floor) * clamp01(continuity);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts`
Expected: PASS, 7 tests

- [ ] **Step 5: Commit**

```bash
git add src/modules/match/upcoming/headtohead/utils/continuity.ts src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts
git commit -m "feat(headtohead): squad continuity share and weight"
```

---

## Task 4: Predicate registry

A predicate is one binary question asked of a single match. It returns `null` when the datum it needs
is missing, which is how a candidate loses meetings without silently scoring them as `false`.

Predicates are evaluated against three different things: a head-to-head meeting oriented to the
upcoming fixture, the home side's own last-10-at-home, and the away side's own last-10-away. Each
baseline statline is oriented to _its own_ reference team, so a predicate needs a separate evaluator
per baseline. `home_win` is the clearest case: on the home baseline it asks "did the reference team
win", on the away baseline it asks "did the reference team lose".

**Files:**

- Create: `src/modules/match/upcoming/headtohead/types/constants.ts`
- Create: `src/modules/match/upcoming/headtohead/utils/predicates.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts`

**Interfaces:**

- Consumes: `OrientedMeeting`, `OrientedGoal` from `utils/orient`.
- Produces: `OrientedStatline`, `PredicateOutcome`, `Predicate`, `ConstantFamily`, `EvaluatedCandidate`, `ConstantsResult` types; `PREDICATES: Predicate[]`; `predicatesFor(family: ConstantFamily): Predicate[]`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts
// Descrizione: Test del registro dei predicati binari.
// Responsabilita: Verificare valutazione, propagazione dei null e coerenza degli evaluator baseline.
// Utilizzo: Regressione sul registro predicates.

import type { OrientedStatline } from '../types/constants';
import { PREDICATES, predicatesFor } from '../utils/predicates';

const line = (over: Partial<OrientedStatline> = {}): OrientedStatline => ({
  goalsFor: 0,
  goalsAgainst: 0,
  goalsTotal: 0,
  htFor: 0,
  htAgainst: 0,
  htGoalsTotal: 0,
  possessionFor: null,
  possessionAgainst: null,
  cornersFor: null,
  cornersAgainst: null,
  cornersTotal: null,
  shotsOnTargetFor: null,
  shotsOnTargetAgainst: null,
  foulsFor: null,
  foulsAgainst: null,
  foulsTotal: null,
  yellowCardsFor: null,
  yellowCardsAgainst: null,
  cardsTotal: null,
  redCardsTotal: null,
  bigChancesFor: null,
  bigChancesAgainst: null,
  goals: null,
  ...over,
});

const byId = (id: string) => {
  const predicate = PREDICATES.find((candidate) => candidate.id === id);
  if (!predicate) throw new Error(`predicato mancante: ${id}`);
  return predicate;
};

describe('registro predicati', () => {
  it('ha identificatori unici', () => {
    const ids = PREDICATES.map((predicate) => predicate.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('fornisce gli evaluator richiesti dal proprio scope', () => {
    for (const predicate of PREDICATES) {
      if (predicate.baselineScope === 'home' || predicate.baselineScope === 'match') {
        expect(typeof predicate.onHomeBaseline).toBe('function');
      }
      if (predicate.baselineScope === 'away' || predicate.baselineScope === 'match') {
        expect(typeof predicate.onAwayBaseline).toBe('function');
      }
    }
  });

  it('separa le due famiglie senza sovrapposizioni', () => {
    const classic = predicatesFor('classic');
    const statistics = predicatesFor('statistics');
    expect(classic.length).toBeGreaterThanOrEqual(14);
    expect(statistics.length).toBeGreaterThanOrEqual(10);
    expect(classic.some((p) => statistics.includes(p))).toBe(false);
  });
});

describe('predicati classici', () => {
  it('valuta over 2.5 sui gol totali', () => {
    const predicate = byId('over_2_5');
    expect(predicate.onMeeting(line({ goalsTotal: 3 }))).toBe(true);
    expect(predicate.onMeeting(line({ goalsTotal: 2 }))).toBe(false);
  });

  it('valuta gol/gol', () => {
    const predicate = byId('btts');
    expect(predicate.onMeeting(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(true);
    expect(predicate.onMeeting(line({ goalsFor: 3, goalsAgainst: 0 }))).toBe(false);
  });

  it('inverte home_win sulla baseline della squadra ospite', () => {
    const predicate = byId('home_win');
    expect(predicate.onHomeBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(false);
  });

  it('restituisce null sul primo tempo quando manca il parziale', () => {
    const predicate = byId('ht_goalless');
    expect(predicate.onMeeting(line({ htGoalsTotal: null }))).toBeNull();
    expect(predicate.onMeeting(line({ htGoalsTotal: 0 }))).toBe(true);
  });
});

describe('predicati statistici', () => {
  it('restituisce null quando la statistica manca', () => {
    const predicate = byId('corners_over_8_5');
    expect(predicate.onMeeting(line({ cornersTotal: null }))).toBeNull();
    expect(predicate.onMeeting(line({ cornersTotal: 9 }))).toBe(true);
    expect(predicate.onMeeting(line({ cornersTotal: 8 }))).toBe(false);
  });

  it('rileva il rigore realizzato dagli eventi gol', () => {
    const predicate = byId('penalty_scored');
    expect(predicate.onMeeting(line({ goals: null }))).toBeNull();
    expect(
      predicate.onMeeting(line({ goals: [{ minute: 20, isFor: true, penalty: false }] })),
    ).toBe(false);
    expect(predicate.onMeeting(line({ goals: [{ minute: 20, isFor: true, penalty: true }] }))).toBe(
      true,
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts`
Expected: FAIL — `Cannot find module '../types/constants'`

- [ ] **Step 3: Create the constant types**

Create `src/modules/match/upcoming/headtohead/types/constants.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/types/constants.ts
// Descrizione: Tipi dei predicati e dei risultati emessi dal motore delle costanti.
// Responsabilita: Definire la forma di un candidato e di una costante ammessa.
// Utilizzo: Consumato da predicates, baseline, constantsEngine e dalle views.

export type ConstantFamily = 'classic' | 'statistics';

/** null significa: il dato necessario non e disponibile per questa partita. */
export type PredicateOutcome = boolean | null;

/** La parte di una sfida orientata su cui un predicato puo ragionare. Definita in utils/orient. */
export type { OrientedGoal, OrientedStatline } from '../utils/orient';

export type BaselineScope = 'home' | 'away' | 'match';

export type Predicate = {
  id: string;
  family: ConstantFamily;
  /** Chiave dentro il namespace i18n del modulo. */
  labelKey: string;
  baselineScope: BaselineScope;
  onMeeting: (line: OrientedStatline) => PredicateOutcome;
  /** Richiesto per scope 'home' e 'match'. Riferimento: la squadra di casa, in casa. */
  onHomeBaseline?: (line: OrientedStatline) => PredicateOutcome;
  /** Richiesto per scope 'away' e 'match'. Riferimento: la squadra ospite, in trasferta. */
  onAwayBaseline?: (line: OrientedStatline) => PredicateOutcome;
};

export type ConstantLabel = 'clearSignal' | 'unconfirmed';

/** Un candidato dopo la valutazione, ammesso o no. */
export type EvaluatedCandidate = {
  predicateId: string;
  labelKey: string;
  family: ConstantFamily;
  /** Sfide su cui il predicato era valutabile. */
  sample: number;
  /** Sfide in cui si e verificato, non pesate. */
  hits: number;
  /** Frequenza pesata per continuita, 0..1. */
  weightedRate: number;
  /** Frequenza attesa dalla forma recente, 0..1. Null se non calcolabile. */
  baselineRate: number | null;
  /** weightedRate meno baselineRate. Null se la baseline manca. */
  delta: number | null;
  admitted: boolean;
  label: ConstantLabel | null;
};

export type ConstantsResult = {
  /** Ordinate per scarto assoluto decrescente e gia tagliate al cap. */
  constants: EvaluatedCandidate[];
  /** Quanti candidati sono stati ammessi prima del cap. */
  admittedCount: number;
  /** Quanti candidati sono stati verificati in tutto. */
  checkedCount: number;
  /** true quando il campione e sotto la soglia minima e la sezione va soppressa. */
  suppressed: boolean;
};
```

- [ ] **Step 4: Create the predicate registry**

Create `src/modules/match/upcoming/headtohead/utils/predicates.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/predicates.ts
// Descrizione: Registro dei predicati binari valutati dal motore delle costanti.
// Responsabilita: Definire cosa si puo chiedere a una partita, per famiglia di mercato.
// Utilizzo: Importato dal motore e dal calcolo della baseline.

import type {
  ConstantFamily,
  OrientedStatline,
  Predicate,
  PredicateOutcome,
} from '../types/constants';

const overTotal =
  (threshold: number, read: (line: OrientedStatline) => number | null) =>
  (line: OrientedStatline): PredicateOutcome => {
    const value = read(line);
    return value === null ? null : value > threshold;
  };

const atLeast =
  (threshold: number, read: (line: OrientedStatline) => number | null) =>
  (line: OrientedStatline): PredicateOutcome => {
    const value = read(line);
    return value === null ? null : value >= threshold;
  };

const goalsTotal = (line: OrientedStatline) => line.goalsTotal;
const cornersTotal = (line: OrientedStatline) => line.cornersTotal;
const cardsTotal = (line: OrientedStatline) => line.cardsTotal;
const foulsTotal = (line: OrientedStatline) => line.foulsTotal;
const htGoalless = (line: OrientedStatline): PredicateOutcome =>
  line.htGoalsTotal === null ? null : line.htGoalsTotal === 0;
const htOver05 = (line: OrientedStatline): PredicateOutcome =>
  line.htGoalsTotal === null ? null : line.htGoalsTotal > 0.5;
const margin2Plus = (line: OrientedStatline): PredicateOutcome =>
  Math.abs(line.goalsFor - line.goalsAgainst) >= 2;
const bothScore = (line: OrientedStatline): PredicateOutcome =>
  line.goalsFor > 0 && line.goalsAgainst > 0;
const penaltyScored = (line: OrientedStatline): PredicateOutcome =>
  line.goals === null ? null : line.goals.some((goal) => goal.penalty);

const CLASSIC: Predicate[] = [
  {
    id: 'home_win',
    family: 'classic',
    labelKey: 'predicates.homeWin',
    baselineScope: 'match',
    onMeeting: (l) => l.goalsFor > l.goalsAgainst,
    onHomeBaseline: (l) => l.goalsFor > l.goalsAgainst,
    onAwayBaseline: (l) => l.goalsFor < l.goalsAgainst,
  },
  {
    id: 'away_win',
    family: 'classic',
    labelKey: 'predicates.awayWin',
    baselineScope: 'match',
    onMeeting: (l) => l.goalsAgainst > l.goalsFor,
    onHomeBaseline: (l) => l.goalsAgainst > l.goalsFor,
    onAwayBaseline: (l) => l.goalsFor > l.goalsAgainst,
  },
  {
    id: 'home_unbeaten',
    family: 'classic',
    labelKey: 'predicates.homeUnbeaten',
    baselineScope: 'match',
    onMeeting: (l) => l.goalsFor >= l.goalsAgainst,
    onHomeBaseline: (l) => l.goalsFor >= l.goalsAgainst,
    onAwayBaseline: (l) => l.goalsFor <= l.goalsAgainst,
  },
  {
    id: 'over_1_5',
    family: 'classic',
    labelKey: 'predicates.over15',
    baselineScope: 'match',
    onMeeting: overTotal(1.5, goalsTotal),
    onHomeBaseline: overTotal(1.5, goalsTotal),
    onAwayBaseline: overTotal(1.5, goalsTotal),
  },
  {
    id: 'over_2_5',
    family: 'classic',
    labelKey: 'predicates.over25',
    baselineScope: 'match',
    onMeeting: overTotal(2.5, goalsTotal),
    onHomeBaseline: overTotal(2.5, goalsTotal),
    onAwayBaseline: overTotal(2.5, goalsTotal),
  },
  {
    id: 'over_3_5',
    family: 'classic',
    labelKey: 'predicates.over35',
    baselineScope: 'match',
    onMeeting: overTotal(3.5, goalsTotal),
    onHomeBaseline: overTotal(3.5, goalsTotal),
    onAwayBaseline: overTotal(3.5, goalsTotal),
  },
  {
    id: 'btts',
    family: 'classic',
    labelKey: 'predicates.btts',
    baselineScope: 'match',
    onMeeting: bothScore,
    onHomeBaseline: bothScore,
    onAwayBaseline: bothScore,
  },
  {
    id: 'home_scores_2plus',
    family: 'classic',
    labelKey: 'predicates.homeScores2Plus',
    baselineScope: 'home',
    onMeeting: (l) => l.goalsFor >= 2,
    onHomeBaseline: (l) => l.goalsFor >= 2,
  },
  {
    id: 'away_scores_2plus',
    family: 'classic',
    labelKey: 'predicates.awayScores2Plus',
    baselineScope: 'away',
    onMeeting: (l) => l.goalsAgainst >= 2,
    onAwayBaseline: (l) => l.goalsFor >= 2,
  },
  {
    id: 'home_clean_sheet',
    family: 'classic',
    labelKey: 'predicates.homeCleanSheet',
    baselineScope: 'home',
    onMeeting: (l) => l.goalsAgainst === 0,
    onHomeBaseline: (l) => l.goalsAgainst === 0,
  },
  {
    id: 'away_clean_sheet',
    family: 'classic',
    labelKey: 'predicates.awayCleanSheet',
    baselineScope: 'away',
    onMeeting: (l) => l.goalsFor === 0,
    onAwayBaseline: (l) => l.goalsAgainst === 0,
  },
  {
    id: 'ht_goalless',
    family: 'classic',
    labelKey: 'predicates.htGoalless',
    baselineScope: 'match',
    onMeeting: htGoalless,
    onHomeBaseline: htGoalless,
    onAwayBaseline: htGoalless,
  },
  {
    id: 'ht_over_0_5',
    family: 'classic',
    labelKey: 'predicates.htOver05',
    baselineScope: 'match',
    onMeeting: htOver05,
    onHomeBaseline: htOver05,
    onAwayBaseline: htOver05,
  },
  {
    id: 'margin_2plus',
    family: 'classic',
    labelKey: 'predicates.margin2Plus',
    baselineScope: 'match',
    onMeeting: margin2Plus,
    onHomeBaseline: margin2Plus,
    onAwayBaseline: margin2Plus,
  },
];

const STATISTICS: Predicate[] = [
  {
    id: 'corners_over_8_5',
    family: 'statistics',
    labelKey: 'predicates.cornersOver85',
    baselineScope: 'match',
    onMeeting: overTotal(8.5, cornersTotal),
    onHomeBaseline: overTotal(8.5, cornersTotal),
    onAwayBaseline: overTotal(8.5, cornersTotal),
  },
  {
    id: 'corners_over_10_5',
    family: 'statistics',
    labelKey: 'predicates.cornersOver105',
    baselineScope: 'match',
    onMeeting: overTotal(10.5, cornersTotal),
    onHomeBaseline: overTotal(10.5, cornersTotal),
    onAwayBaseline: overTotal(10.5, cornersTotal),
  },
  {
    id: 'cards_over_3_5',
    family: 'statistics',
    labelKey: 'predicates.cardsOver35',
    baselineScope: 'match',
    onMeeting: overTotal(3.5, cardsTotal),
    onHomeBaseline: overTotal(3.5, cardsTotal),
    onAwayBaseline: overTotal(3.5, cardsTotal),
  },
  {
    id: 'cards_over_4_5',
    family: 'statistics',
    labelKey: 'predicates.cardsOver45',
    baselineScope: 'match',
    onMeeting: overTotal(4.5, cardsTotal),
    onHomeBaseline: overTotal(4.5, cardsTotal),
    onAwayBaseline: overTotal(4.5, cardsTotal),
  },
  {
    id: 'fouls_over_21_5',
    family: 'statistics',
    labelKey: 'predicates.foulsOver215',
    baselineScope: 'match',
    onMeeting: overTotal(21.5, foulsTotal),
    onHomeBaseline: overTotal(21.5, foulsTotal),
    onAwayBaseline: overTotal(21.5, foulsTotal),
  },
  {
    id: 'home_sot_3plus',
    family: 'statistics',
    labelKey: 'predicates.homeSot3Plus',
    baselineScope: 'home',
    onMeeting: atLeast(3, (l) => l.shotsOnTargetFor),
    onHomeBaseline: atLeast(3, (l) => l.shotsOnTargetFor),
  },
  {
    id: 'away_sot_3plus',
    family: 'statistics',
    labelKey: 'predicates.awaySot3Plus',
    baselineScope: 'away',
    onMeeting: atLeast(3, (l) => l.shotsOnTargetAgainst),
    onAwayBaseline: atLeast(3, (l) => l.shotsOnTargetFor),
  },
  {
    id: 'home_possession_55plus',
    family: 'statistics',
    labelKey: 'predicates.homePossession55Plus',
    baselineScope: 'home',
    onMeeting: atLeast(55, (l) => l.possessionFor),
    onHomeBaseline: atLeast(55, (l) => l.possessionFor),
  },
  {
    id: 'red_card',
    family: 'statistics',
    labelKey: 'predicates.redCard',
    baselineScope: 'match',
    onMeeting: atLeast(1, (l) => l.redCardsTotal),
    onHomeBaseline: atLeast(1, (l) => l.redCardsTotal),
    onAwayBaseline: atLeast(1, (l) => l.redCardsTotal),
  },
  {
    id: 'penalty_scored',
    family: 'statistics',
    labelKey: 'predicates.penaltyScored',
    baselineScope: 'match',
    onMeeting: penaltyScored,
    onHomeBaseline: penaltyScored,
    onAwayBaseline: penaltyScored,
  },
];

export const PREDICATES: Predicate[] = [...CLASSIC, ...STATISTICS];

export function predicatesFor(family: ConstantFamily): Predicate[] {
  return PREDICATES.filter((predicate) => predicate.family === family);
}
```

- [ ] **Step 5: Add the predicate labels to both i18n bundles**

In `src/modules/match/upcoming/headtohead/i18n/it.json`, add this key inside the root object:

```json
  "predicates": {
    "homeWin": "Vince {{home}}",
    "awayWin": "Vince {{away}}",
    "homeUnbeaten": "{{home}} non perde",
    "over15": "Over 1.5",
    "over25": "Over 2.5",
    "over35": "Over 3.5",
    "btts": "Gol/Gol",
    "homeScores2Plus": "{{home}} segna 2+",
    "awayScores2Plus": "{{away}} segna 2+",
    "homeCleanSheet": "{{home}} non subisce",
    "awayCleanSheet": "{{away}} non subisce",
    "htGoalless": "0-0 al primo tempo",
    "htOver05": "Gol nel primo tempo",
    "margin2Plus": "Scarto di 2+ gol",
    "cornersOver85": "Piu di 8.5 corner",
    "cornersOver105": "Piu di 10.5 corner",
    "cardsOver35": "Piu di 3.5 cartellini",
    "cardsOver45": "Piu di 4.5 cartellini",
    "foulsOver215": "Piu di 21.5 falli",
    "homeSot3Plus": "{{home}} 3+ tiri in porta",
    "awaySot3Plus": "{{away}} 3+ tiri in porta",
    "homePossession55Plus": "{{home}} sopra il 55% di possesso",
    "redCard": "Espulsione",
    "penaltyScored": "Rigore realizzato"
  }
```

In `src/modules/match/upcoming/headtohead/i18n/en.json`, add the English equivalent:

```json
  "predicates": {
    "homeWin": "{{home}} win",
    "awayWin": "{{away}} win",
    "homeUnbeaten": "{{home}} unbeaten",
    "over15": "Over 1.5",
    "over25": "Over 2.5",
    "over35": "Over 3.5",
    "btts": "Both teams score",
    "homeScores2Plus": "{{home}} score 2+",
    "awayScores2Plus": "{{away}} score 2+",
    "homeCleanSheet": "{{home}} clean sheet",
    "awayCleanSheet": "{{away}} clean sheet",
    "htGoalless": "Goalless at half time",
    "htOver05": "Goal in the first half",
    "margin2Plus": "Winning margin 2+",
    "cornersOver85": "Over 8.5 corners",
    "cornersOver105": "Over 10.5 corners",
    "cardsOver35": "Over 3.5 cards",
    "cardsOver45": "Over 4.5 cards",
    "foulsOver215": "Over 21.5 fouls",
    "homeSot3Plus": "{{home}} 3+ shots on target",
    "awaySot3Plus": "{{away}} 3+ shots on target",
    "homePossession55Plus": "{{home}} above 55% possession",
    "redCard": "Red card",
    "penaltyScored": "Penalty scored"
  }
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts`
Expected: PASS, 9 tests

- [ ] **Step 7: Commit**

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): binary predicate registry per market family"
```

---

## Task 5: Baseline rates

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/baseline.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts`

**Interfaces:**

- Consumes: `Predicate`, `OrientedStatline`, `PredicateOutcome` from `types/constants`; `BaselineMatch` from `types/domain`.
- Produces: `orientBaselineMatch(match: BaselineMatch): OrientedStatline`; `baselineRate(predicate: Predicate, homeLines: OrientedStatline[], awayLines: OrientedStatline[]): number | null`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts
// Descrizione: Test del calcolo delle frequenze di baseline.
// Responsabilita: Verificare scope home/away/match, media delle due parti e gestione dei dati assenti.
// Utilizzo: Regressione sulla utility baseline.

import type { Predicate } from '../types/constants';
import type { BaselineMatch } from '../types/domain';
import { baselineRate, orientBaselineMatch } from '../utils/baseline';

const match = (scoreHome: number, scoreAway: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId: 1,
  date: '2026-05-01T00:00:00Z',
  teamWasHome,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
});

const homeWin: Predicate = {
  id: 'home_win',
  family: 'classic',
  labelKey: 'predicates.homeWin',
  baselineScope: 'match',
  onMeeting: (l) => l.goalsFor > l.goalsAgainst,
  onHomeBaseline: (l) => l.goalsFor > l.goalsAgainst,
  onAwayBaseline: (l) => l.goalsFor < l.goalsAgainst,
};

const homeScores: Predicate = {
  id: 'home_scores_2plus',
  family: 'classic',
  labelKey: 'predicates.homeScores2Plus',
  baselineScope: 'home',
  onMeeting: (l) => l.goalsFor >= 2,
  onHomeBaseline: (l) => l.goalsFor >= 2,
};

describe('orientBaselineMatch()', () => {
  it('esprime i gol dal punto di vista della squadra di riferimento', () => {
    expect(orientBaselineMatch(match(3, 1, true)).goalsFor).toBe(3);
    expect(orientBaselineMatch(match(3, 1, false)).goalsFor).toBe(1);
    expect(orientBaselineMatch(match(3, 1, false)).goalsAgainst).toBe(3);
  });
});

describe('baselineRate()', () => {
  const homeLines = [
    match(2, 0, true),
    match(1, 1, true),
    match(0, 1, true),
    match(3, 2, true),
  ].map(orientBaselineMatch);
  const awayLines = [match(0, 2, false), match(1, 1, false), match(2, 0, false)].map(
    orientBaselineMatch,
  );

  it('scope match: media delle due frequenze', () => {
    // casa: 2 vittorie su 4 = 0.5. trasferta: la squadra ospite perde in 1 caso su 3 = 0.333.
    expect(baselineRate(homeWin, homeLines, awayLines)).toBeCloseTo(0.4167, 3);
  });

  it('scope home: usa solo la baseline di casa', () => {
    expect(baselineRate(homeScores, homeLines, awayLines)).toBeCloseTo(0.5, 6);
  });

  it('restituisce null senza partite utilizzabili', () => {
    expect(baselineRate(homeScores, [], awayLines)).toBeNull();
  });

  it('ignora le partite in cui il predicato non e valutabile', () => {
    const htPredicate: Predicate = {
      id: 'ht_goalless',
      family: 'classic',
      labelKey: 'predicates.htGoalless',
      baselineScope: 'home',
      onMeeting: (l) => (l.htGoalsTotal === null ? null : l.htGoalsTotal === 0),
      onHomeBaseline: (l) => (l.htGoalsTotal === null ? null : l.htGoalsTotal === 0),
    };
    expect(baselineRate(htPredicate, homeLines, awayLines)).toBeNull();
  });

  it('scope match con una sola parte disponibile usa quella parte', () => {
    expect(baselineRate(homeWin, homeLines, [])).toBeCloseTo(0.5, 6);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts`
Expected: FAIL — `Cannot find module '../utils/baseline'`

- [ ] **Step 3: Write the implementation**

Create `src/modules/match/upcoming/headtohead/utils/baseline.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/baseline.ts
// Descrizione: Frequenze attese dalla forma recente delle due squadre.
// Responsabilita: Orientare le partite di baseline e calcolare il tasso di riferimento per predicato.
// Utilizzo: Usato dal motore delle costanti per confrontare il testa a testa con la normalita.

import type { OrientedStatline, Predicate, PredicateOutcome } from '../types/constants';
import type { BaselineMatch } from '../types/domain';
import { buildStatline } from './orient';

/** Orienta una partita di baseline sul punto di vista della sua squadra di riferimento. */
export function orientBaselineMatch(source: BaselineMatch): OrientedStatline {
  // Nella baseline ogni gol appartiene alla squadra di riferimento, quindi forTeamId resta null.
  return buildStatline({
    wasHome: source.teamWasHome,
    scoreHome: source.scoreHome,
    scoreAway: source.scoreAway,
    htHome: source.htHome,
    htAway: source.htAway,
    stats: source.stats,
    goals: source.goals,
    forTeamId: null,
  });
}

const rateOf = (
  lines: OrientedStatline[],
  evaluate: ((line: OrientedStatline) => PredicateOutcome) | undefined,
): number | null => {
  if (!evaluate) return null;
  let hits = 0;
  let sample = 0;
  for (const line of lines) {
    const outcome = evaluate(line);
    if (outcome === null) continue;
    sample += 1;
    if (outcome) hits += 1;
  }
  return sample === 0 ? null : hits / sample;
};

/**
 * Tasso di riferimento del predicato.
 * Scope 'home' o 'away' usano una sola parte; 'match' media le due parti disponibili.
 */
export function baselineRate(
  predicate: Predicate,
  homeLines: OrientedStatline[],
  awayLines: OrientedStatline[],
): number | null {
  const homeRate = rateOf(homeLines, predicate.onHomeBaseline);
  const awayRate = rateOf(awayLines, predicate.onAwayBaseline);

  if (predicate.baselineScope === 'home') return homeRate;
  if (predicate.baselineScope === 'away') return awayRate;

  const parts = [homeRate, awayRate].filter((rate): rate is number => rate !== null);
  if (parts.length === 0) return null;
  return parts.reduce((acc, rate) => acc + rate, 0) / parts.length;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts`
Expected: PASS, 6 tests

- [ ] **Step 5: Commit**

```bash
git add src/modules/match/upcoming/headtohead/utils/baseline.ts src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts
git commit -m "feat(headtohead): baseline rates from recent form"
```

---

## Task 6: The constants engine

This is the module's most consequential file. Every threshold it applies was approved in the design
spec and must not drift.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/constantsEngine.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/constantsEngine.test.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/utilsPurity.test.ts`

**Interfaces:**

- Consumes: `orientMeeting` from `utils/orient`; `orientBaselineMatch`, `baselineRate` from `utils/baseline`; `predicatesFor` from `utils/predicates`; `continuityWeight` from `utils/continuity`; `THRESHOLDS`.
- Produces: `computeConstants(model: HeadToHeadModel, family: ConstantFamily): ConstantsResult`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/constantsEngine.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/constantsEngine.test.ts
// Descrizione: Test del motore delle costanti.
// Responsabilita: Verificare soglie di ammissione, pesatura, ordinamento, cap ed etichette.
// Utilizzo: Regressione principale della logica statistica del modulo.

import type { BaselineMatch, H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeConstants } from '../utils/constantsEngine';

const HOME = 10;
const AWAY = 20;

/** Sfida sempre in casa della squadra di casa, cosi l orientamento resta neutro. */
const meeting = (
  fixtureId: number,
  scoreHome: number,
  scoreAway: number,
  continuity: number | null = 1,
): H2HMeeting => ({
  fixtureId,
  date: `2025-0${fixtureId}-01T00:00:00Z`,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome,
  scoreAway,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
  continuity,
});

const baseline = (scoreHome: number, scoreAway: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId: 900,
  date: '2026-05-01T00:00:00Z',
  teamWasHome,
  scoreHome,
  scoreAway,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
});

const model = (
  meetings: H2HMeeting[],
  homeBaseline: BaselineMatch[] = [],
  awayBaseline: BaselineMatch[] = [],
): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline,
  awayBaseline,
});

describe('computeConstants() — soglia campione', () => {
  it('sopprime la sezione sotto le 4 sfide', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 3, 0), meeting(3, 2, 1)]),
      'classic',
    );
    expect(result.suppressed).toBe(true);
    expect(result.constants).toHaveLength(0);
  });

  it('non sopprime a esattamente 4 sfide', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 3, 0), meeting(3, 2, 1), meeting(4, 4, 0)]),
      'classic',
    );
    expect(result.suppressed).toBe(false);
  });
});

describe('computeConstants() — soglia di dominanza', () => {
  const homeBase = [
    baseline(0, 0, true),
    baseline(0, 0, true),
    baseline(0, 0, true),
    baseline(0, 0, true),
  ];

  it('ammette a esattamente il 75%', () => {
    // 3 sfide su 4 con la squadra di casa che segna 2+, baseline 0%.
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 1, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBeCloseTo(0.75, 6);
    expect(candidate?.admitted).toBe(true);
  });

  it('scarta appena sotto la dominanza', () => {
    // 3 sfide su 5 = 60%.
    const result = computeConstants(
      model(
        [meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 1, 0), meeting(5, 1, 0)],
        homeBase,
      ),
      'classic',
    );
    expect(result.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(false);
  });
});

describe('computeConstants() — soglia di scarto', () => {
  it('scarta quando lo scarto e sotto 20 punti anche se dominante', () => {
    // 4 sfide su 4 con la squadra di casa che segna 2+ ma la baseline e gia all 85%.
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(1, 0, true),
    ];
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate).toBeUndefined();
  });

  it('scarta quando la baseline non e calcolabile', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)]),
      'classic',
    );
    expect(result.constants.every((c) => c.baselineRate !== null)).toBe(true);
  });
});

describe('computeConstants() — pesatura per continuita', () => {
  it('abbassa il tasso quando la sfida discordante ha continuita alta', () => {
    const withWeights = computeConstants(
      model(
        [meeting(1, 2, 0, 1), meeting(2, 2, 0, 1), meeting(3, 2, 0, 0), meeting(4, 0, 0, 1)],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    const candidate = withWeights.constants.find((c) => c.predicateId === 'home_scores_2plus');
    // pesi: 1, 1, 0.4, 1 -> hit su 1+1+0.4 = 2.4 su 3.4
    expect(candidate?.weightedRate).toBeCloseTo(2.4 / 3.4, 4);
    expect(candidate?.hits).toBe(3);
    expect(candidate?.sample).toBe(4);
  });

  it('tratta la continuita ignota come peso pieno', () => {
    const result = computeConstants(
      model(
        [
          meeting(1, 2, 0, null),
          meeting(2, 2, 0, null),
          meeting(3, 2, 0, null),
          meeting(4, 2, 0, null),
        ],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBeCloseTo(1, 6);
  });
});

describe('computeConstants() — ordinamento, cap ed etichette', () => {
  const meetings = [
    meeting(1, 3, 0),
    meeting(2, 3, 0),
    meeting(3, 3, 0),
    meeting(4, 3, 0),
    meeting(5, 3, 0),
  ];
  const homeBase = [baseline(0, 0, true), baseline(0, 0, true)];
  const awayBase = [baseline(0, 0, false), baseline(0, 0, false)];

  it('ordina per scarto assoluto decrescente', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    const deltas = result.constants.map((c) => Math.abs(c.delta ?? 0));
    expect([...deltas].sort((a, b) => b - a)).toEqual(deltas);
  });

  it('non mostra piu di 4 costanti', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    expect(result.constants.length).toBeLessThanOrEqual(4);
  });

  it('espone il denominatore dei candidati verificati', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    expect(result.checkedCount).toBe(14);
    expect(result.admittedCount).toBeGreaterThanOrEqual(result.constants.length);
  });

  it('etichetta segnale netto sopra 5 sfide e 30 punti di scarto', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.label).toBe('clearSignal');
  });
});

describe('computeConstants() — nessun candidato ammesso', () => {
  it('restituisce lista vuota senza sopprimere la sezione', () => {
    // Sfide alternate: nessun predicato raggiunge la dominanza.
    const result = computeConstants(
      model(
        [meeting(1, 1, 1), meeting(2, 2, 0), meeting(3, 0, 2), meeting(4, 1, 1)],
        [baseline(1, 1, true)],
        [baseline(1, 1, false)],
      ),
      'classic',
    );
    expect(result.suppressed).toBe(false);
    expect(result.constants).toHaveLength(0);
    expect(result.admittedCount).toBe(0);
  });
});

describe('computeConstants() — famiglie', () => {
  it('valuta solo i predicati della famiglia richiesta', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)]),
      'statistics',
    );
    expect(result.checkedCount).toBe(10);
    expect(result.constants.every((c) => c.family === 'statistics')).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/constantsEngine.test.ts`
Expected: FAIL — `Cannot find module '../utils/constantsEngine'`

- [ ] **Step 3: Write the implementation**

Create `src/modules/match/upcoming/headtohead/utils/constantsEngine.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/constantsEngine.ts
// Descrizione: Motore che decide quali andamenti ricorrenti meritano di essere mostrati.
// Responsabilita: Pesare le sfide, confrontare con la baseline, applicare le soglie e ordinare.
// Utilizzo: Chiamato dalle views tramite l hook di orchestrazione. Funzione pura, testabile da sola.

import { THRESHOLDS } from '../constants/thresholds';
import type {
  ConstantFamily,
  ConstantLabel,
  ConstantsResult,
  EvaluatedCandidate,
  OrientedStatline,
} from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';
import { baselineRate, orientBaselineMatch } from './baseline';
import { continuityWeight } from './continuity';
import { orientMeeting } from './orient';
import { predicatesFor } from './predicates';

const labelFor = (sample: number, delta: number): ConstantLabel =>
  sample >= THRESHOLDS.clearSignalMinMeetings && Math.abs(delta) >= THRESHOLDS.clearSignalMinDelta
    ? 'clearSignal'
    : 'unconfirmed';

// Il lato di dominanza deve concordare con il segno dello scarto: una frequenza alta è ammessa
// solo quando accade più del normale (scarto positivo), una bassa solo quando accade meno del
// normale (scarto negativo).
const sideAndSignAgree = (rate: number, delta: number): boolean =>
  (rate >= THRESHOLDS.dominanceHigh && delta >= THRESHOLDS.minDelta) ||
  (rate <= THRESHOLDS.dominanceLow && delta <= -THRESHOLDS.minDelta);

export function computeConstants(model: HeadToHeadModel, family: ConstantFamily): ConstantsResult {
  const predicates = predicatesFor(family);

  if (model.meetings.length < THRESHOLDS.minMeetings) {
    return {
      constants: [],
      admittedCount: 0,
      checkedCount: predicates.length,
      suppressed: true,
    };
  }

  const oriented = model.meetings.map((meeting) => orientMeeting(meeting, model.orientation));
  const homeLines: OrientedStatline[] = model.homeBaseline.map(orientBaselineMatch);
  const awayLines: OrientedStatline[] = model.awayBaseline.map(orientBaselineMatch);

  const evaluated: EvaluatedCandidate[] = [];

  for (const predicate of predicates) {
    let hits = 0;
    let sample = 0;
    let weightedHits = 0;
    let weightTotal = 0;

    for (const line of oriented) {
      const outcome = predicate.onMeeting(line);
      if (outcome === null) continue;
      const weight = continuityWeight(line.continuity);
      sample += 1;
      weightTotal += weight;
      if (outcome) {
        hits += 1;
        weightedHits += weight;
      }
    }

    if (sample < THRESHOLDS.minMeetings || weightTotal === 0) continue;

    const weightedRate = weightedHits / weightTotal;
    const base = baselineRate(predicate, homeLines, awayLines);
    const delta = base === null ? null : weightedRate - base;
    const admitted = delta !== null && sideAndSignAgree(weightedRate, delta);

    evaluated.push({
      predicateId: predicate.id,
      labelKey: predicate.labelKey,
      family: predicate.family,
      sample,
      hits,
      weightedRate,
      baselineRate: base,
      delta,
      admitted,
      label: admitted && delta !== null ? labelFor(sample, delta) : null,
    });
  }

  const admittedCandidates = evaluated
    .filter((candidate) => candidate.admitted)
    .sort((a, b) => Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0));

  return {
    constants: admittedCandidates.slice(0, THRESHOLDS.displayCap),
    admittedCount: admittedCandidates.length,
    checkedCount: predicates.length,
    suppressed: false,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/constantsEngine.test.ts`
Expected: PASS, 14 tests

- [ ] **Step 5: Add the purity guard test**

Create `src/modules/match/upcoming/headtohead/__tests__/utilsPurity.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/utilsPurity.test.ts
// Descrizione: Test che impedisce alle utility pure di acquisire dipendenze runtime.
// Responsabilita: Garantire che utils resti testabile senza rete e senza React.
// Utilizzo: Regressione architetturale del modulo.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const UTILS_DIR = join(__dirname, '..', 'utils');
const FORBIDDEN = ['react', '@tanstack/react-query', '@/core/supabase', 'react-native'];

describe('utils del modulo headtohead', () => {
  it('non importa React, TanStack Query o Supabase', () => {
    const files = readdirSync(UTILS_DIR).filter((name) => name.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = readFileSync(join(UTILS_DIR, file), 'utf8');
      for (const forbidden of FORBIDDEN) {
        expect(source).not.toContain(`from '${forbidden}'`);
      }
    }
  });
});
```

- [ ] **Step 6: Run the purity test**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/utilsPurity.test.ts`
Expected: PASS

- [ ] **Step 7: Export from the barrel**

In `src/modules/match/upcoming/headtohead/index.ts`, add:

```ts
export { computeConstants } from './utils/constantsEngine';
export type { ConstantFamily, ConstantsResult, EvaluatedCandidate } from './types/constants';
```

- [ ] **Step 8: Verify the module and commit**

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: lint, typecheck and all tests pass.

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): constants engine with weighted rates and admission thresholds"
```

---

## Task 7: Goal timing

Powers the classic-only "Quando si sblocca" block. The three headline figures and the half-by-half
split are claims the tab stands behind; the six bands are texture and never produce a constant on
their own.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/goalTiming.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts`

**Interfaces:**

- Consumes: `orientMeeting`, `OrientedMeeting` from `utils/orient`; `HeadToHeadModel` from `types/domain`.
- Produces: `GoalTimingBand`, `GoalTimingSummary` types; `computeGoalTiming(model: HeadToHeadModel): GoalTimingSummary`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts
// Descrizione: Test del blocco "quando si sblocca".
// Responsabilita: Verificare primo gol, chi sblocca, 0-0 all intervallo, fasce e copertura.
// Utilizzo: Regressione sulla utility goalTiming.

import type { H2HGoal, H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeGoalTiming } from '../utils/goalTiming';

const HOME = 10;
const AWAY = 20;

const meeting = (
  fixtureId: number,
  goals: H2HGoal[] | null,
  htHome: number | null = 0,
  htAway: number | null = 0,
): H2HMeeting => ({
  fixtureId,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome: 0,
  scoreAway: 0,
  htHome,
  htAway,
  stats: null,
  goals,
  continuity: null,
});

const model = (meetings: H2HMeeting[]): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline: [],
  awayBaseline: [],
});

describe('computeGoalTiming()', () => {
  it('dichiara la copertura degli eventi gol', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [{ minute: 20, teamId: HOME, penalty: false }]),
        meeting(2, null),
        meeting(3, []),
      ]),
    );
    expect(result.total).toBe(3);
    expect(result.covered).toBe(2);
  });

  it('calcola il minuto medio del primo gol', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 47, teamId: HOME, penalty: false },
          { minute: 80, teamId: AWAY, penalty: false },
        ]),
        meeting(2, [{ minute: 7, teamId: AWAY, penalty: false }]),
      ]),
    );
    expect(result.firstGoalMinute).toBe(27);
  });

  it('conta chi sblocca, orientato sulla partita in arrivo', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [{ minute: 10, teamId: HOME, penalty: false }]),
        meeting(2, [{ minute: 12, teamId: HOME, penalty: false }]),
        meeting(3, [{ minute: 30, teamId: AWAY, penalty: false }]),
      ]),
    );
    expect(result.openedByHome).toBe(2);
    expect(result.openedByAway).toBe(1);
  });

  it('conta gli 0-0 all intervallo solo sulle sfide col parziale', () => {
    const result = computeGoalTiming(
      model([meeting(1, [], 0, 0), meeting(2, [], 1, 0), meeting(3, [], null, null)]),
    );
    expect(result.goallessHalfTime).toBe(1);
    expect(result.goallessHalfTimeSample).toBe(2);
  });

  it('distribuisce i gol nelle sei fasce da quindici minuti', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 7, teamId: HOME, penalty: false },
          { minute: 30, teamId: HOME, penalty: false },
          { minute: 47, teamId: AWAY, penalty: false },
          { minute: 90, teamId: HOME, penalty: false },
        ]),
      ]),
    );
    expect(result.bands.map((band) => band.goals)).toEqual([1, 1, 0, 1, 0, 1]);
    expect(result.bands[0]?.share).toBeCloseTo(0.25, 6);
  });

  it('assegna i recuperi oltre il 90 all ultima fascia', () => {
    const result = computeGoalTiming(
      model([meeting(1, [{ minute: 96, teamId: HOME, penalty: false }])]),
    );
    expect(result.bands[5]?.goals).toBe(1);
  });

  it('separa primo e secondo tempo sul minuto 45', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 45, teamId: HOME, penalty: false },
          { minute: 46, teamId: HOME, penalty: false },
        ]),
      ]),
    );
    expect(result.firstHalfGoals).toBe(1);
    expect(result.secondHalfGoals).toBe(1);
  });

  it('restituisce null sul primo gol senza sfide coperte', () => {
    const result = computeGoalTiming(model([meeting(1, null)]));
    expect(result.firstGoalMinute).toBeNull();
    expect(result.covered).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts`
Expected: FAIL — `Cannot find module '../utils/goalTiming'`

- [ ] **Step 3: Write the implementation**

Create `src/modules/match/upcoming/headtohead/utils/goalTiming.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/goalTiming.ts
// Descrizione: Sintesi di quando si sbloccano gli scontri diretti.
// Responsabilita: Primo gol, chi sblocca, 0-0 all intervallo, distribuzione per fasce e copertura.
// Utilizzo: Usato dalla sola vista classica. Funzione pura.

import type { HeadToHeadModel } from '../types/domain';
import { orientMeeting } from './orient';

export type GoalTimingBand = {
  from: number;
  to: number;
  goals: number;
  /** Quota sui gol coperti, 0..1. */
  share: number;
};

export type GoalTimingSummary = {
  /** Sfide con eventi gol disponibili. */
  covered: number;
  /** Sfide totali. */
  total: number;
  /** Minuto medio di apertura, arrotondato. Null se nessuna sfida coperta ha gol. */
  firstGoalMinute: number | null;
  openedByHome: number;
  openedByAway: number;
  goallessHalfTime: number;
  /** Sfide con parziale disponibile, denominatore di goallessHalfTime. */
  goallessHalfTimeSample: number;
  bands: GoalTimingBand[];
  firstHalfGoals: number;
  secondHalfGoals: number;
};

const BAND_EDGES: ReadonlyArray<readonly [number, number]> = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
  [76, 90],
];

const bandIndexOf = (minute: number): number => {
  if (minute <= 15) return 0;
  if (minute <= 30) return 1;
  if (minute <= 45) return 2;
  if (minute <= 60) return 3;
  if (minute <= 75) return 4;
  return 5;
};

export function computeGoalTiming(model: HeadToHeadModel): GoalTimingSummary {
  const oriented = model.meetings.map((meeting) => orientMeeting(meeting, model.orientation));

  const counts = [0, 0, 0, 0, 0, 0];
  const firstGoalMinutes: number[] = [];
  let covered = 0;
  let openedByHome = 0;
  let openedByAway = 0;
  let firstHalfGoals = 0;
  let secondHalfGoals = 0;
  let goallessHalfTime = 0;
  let goallessHalfTimeSample = 0;

  for (const meeting of oriented) {
    if (meeting.htGoalsTotal !== null) {
      goallessHalfTimeSample += 1;
      if (meeting.htGoalsTotal === 0) goallessHalfTime += 1;
    }

    const goals = meeting.goals;
    if (goals === null) continue;
    covered += 1;
    if (goals.length === 0) continue;

    const sorted = [...goals].sort((a, b) => a.minute - b.minute);
    const opener = sorted[0];
    if (opener) {
      firstGoalMinutes.push(opener.minute);
      if (opener.isFor) openedByHome += 1;
      else openedByAway += 1;
    }

    for (const goal of sorted) {
      counts[bandIndexOf(goal.minute)] += 1;
      if (goal.minute <= 45) firstHalfGoals += 1;
      else secondHalfGoals += 1;
    }
  }

  const totalGoals = counts.reduce((acc, value) => acc + value, 0);

  return {
    covered,
    total: model.meetings.length,
    firstGoalMinute:
      firstGoalMinutes.length === 0
        ? null
        : Math.round(
            firstGoalMinutes.reduce((acc, minute) => acc + minute, 0) / firstGoalMinutes.length,
          ),
    openedByHome,
    openedByAway,
    goallessHalfTime,
    goallessHalfTimeSample,
    bands: BAND_EDGES.map((edge, index) => ({
      from: edge[0],
      to: edge[1],
      goals: counts[index] ?? 0,
      share: totalGoals === 0 ? 0 : (counts[index] ?? 0) / totalGoals,
    })),
    firstHalfGoals,
    secondHalfGoals,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts`
Expected: PASS, 8 tests

- [ ] **Step 5: Commit**

```bash
git add src/modules/match/upcoming/headtohead/utils/goalTiming.ts src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts
git commit -m "feat(headtohead): goal timing summary for the classic view"
```

---

## Task 8: Header summary — balance, timeline, streaks, venue split, repeated scorelines

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/summary.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/summary.test.ts`

**Interfaces:**

- Consumes: `orientMeeting` from `utils/orient`; `HeadToHeadModel`, `H2HMeeting` from `types/domain`.
- Produces: `ResultDot`, `H2HBalance`, `Streak`, `RepeatedScoreline`, `H2HSummary` types; `computeSummary(model: HeadToHeadModel): H2HSummary`; `filterByVenue(model: HeadToHeadModel, onlyUpcomingVenue: boolean): HeadToHeadModel`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/summary.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/summary.test.ts
// Descrizione: Test della sintesi di intestazione del testa a testa.
// Responsabilita: Verificare bilancio, timeline, strisce aperte, filtro campo e risultati ripetuti.
// Utilizzo: Regressione sulla utility summary.

import type { H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeSummary, filterByVenue } from '../utils/summary';

const HOME = 10;
const AWAY = 20;

const meeting = (
  fixtureId: number,
  date: string,
  homeTeamId: number,
  scoreHome: number,
  scoreAway: number,
  seasonName = '2025/2026',
  continuity: number | null = null,
): H2HMeeting => ({
  fixtureId,
  date,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName,
  homeTeamId,
  awayTeamId: homeTeamId === HOME ? AWAY : HOME,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
  continuity,
});

const model = (meetings: H2HMeeting[]): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline: [],
  awayBaseline: [],
});

describe('computeSummary() — bilancio', () => {
  it('conta vittorie, pareggi e sconfitte dal punto di vista della squadra di casa', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', AWAY, 0, 2),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 3, 1),
        meeting(3, '2025-03-15T00:00:00Z', AWAY, 1, 2),
        meeting(4, '2024-10-05T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.balance.homeWins).toBe(3);
    expect(result.balance.draws).toBe(1);
    expect(result.balance.awayWins).toBe(0);
    expect(result.balance.meetings).toBe(4);
  });

  it('conta le stagioni distinte', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0, '2025/2026'),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 1, 0, '2025/2026'),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 0, '2024/2025'),
      ]),
    );
    expect(result.balance.seasons).toBe(2);
  });
});

describe('computeSummary() — timeline', () => {
  it('mette la sfida piu recente per prima', () => {
    const result = computeSummary(
      model([
        meeting(1, '2024-10-05T00:00:00Z', HOME, 0, 1),
        meeting(2, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.timeline).toEqual(['W', 'D', 'L']);
  });

  it('non supera gli otto pallini', () => {
    const meetings = Array.from({ length: 12 }, (_, index) =>
      meeting(index, `2025-01-${String(index + 1).padStart(2, '0')}T00:00:00Z`, HOME, 1, 0),
    );
    expect(computeSummary(model(meetings)).timeline).toHaveLength(8);
  });
});

describe('computeSummary() — strisce aperte', () => {
  it('rileva la striscia di vittorie in corso', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 1),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.streaks).toContainEqual({ kind: 'homeWins', length: 2 });
  });

  it('rileva l assenza di pareggi', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 3, 1),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.streaks).toContainEqual({ kind: 'noDraw', length: 2 });
  });

  it('non emette strisce di lunghezza inferiore a due', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 1),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 2, 0),
      ]),
    );
    expect(result.streaks).toHaveLength(0);
  });
});

describe('computeSummary() — risultati ripetuti', () => {
  it('riporta solo i punteggi usciti almeno due volte, orientati', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 2),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 3, 1),
      ]),
    );
    expect(result.repeatedScorelines).toEqual([{ scoreline: '2-0', count: 2 }]);
  });
});

describe('computeSummary() — indice di continuita', () => {
  it('media le continuita disponibili', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0, '2025/2026', 1),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 1, 0, '2025/2026', 0.5),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 0, '2024/2025', null),
      ]),
    );
    expect(result.continuityIndex).toBeCloseTo(0.75, 6);
  });

  it('restituisce null quando nessuna sfida ha il dato', () => {
    const result = computeSummary(model([meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0)]));
    expect(result.continuityIndex).toBeNull();
  });
});

describe('filterByVenue()', () => {
  it('tiene solo le sfide giocate nello stadio della partita in arrivo', () => {
    const source = model([
      meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
      meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 1),
    ]);
    expect(filterByVenue(source, true).meetings).toHaveLength(1);
    expect(filterByVenue(source, true).meetings[0]?.fixtureId).toBe(1);
    expect(filterByVenue(source, false).meetings).toHaveLength(2);
  });

  it('non tocca le baseline', () => {
    const source = model([meeting(1, '2026-01-24T00:00:00Z', AWAY, 0, 1)]);
    expect(filterByVenue(source, true).homeBaseline).toBe(source.homeBaseline);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/summary.test.ts`
Expected: FAIL — `Cannot find module '../utils/summary'`

- [ ] **Step 3: Write the implementation**

Create `src/modules/match/upcoming/headtohead/utils/summary.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/summary.ts
// Descrizione: Sintesi di intestazione del testa a testa.
// Responsabilita: Bilancio, timeline, strisce aperte, filtro per campo e risultati ripetuti.
// Utilizzo: Consumata dall intestazione in entrambe le famiglie di mercato. Funzione pura.

import type { HeadToHeadModel } from '../types/domain';
import type { OrientedMeeting } from './orient';
import { orientMeeting } from './orient';

/** Esito dal punto di vista della squadra che gioca in casa nella partita in arrivo. */
export type ResultDot = 'W' | 'D' | 'L';

export type H2HBalance = {
  homeWins: number;
  draws: number;
  awayWins: number;
  meetings: number;
  seasons: number;
};

export type StreakKind = 'homeWins' | 'awayWins' | 'homeUnbeaten' | 'noDraw';

export type Streak = {
  kind: StreakKind;
  length: number;
};

export type RepeatedScoreline = {
  /** Orientato sulla partita in arrivo, per esempio "2-0" a favore della squadra di casa. */
  scoreline: string;
  count: number;
};

export type H2HSummary = {
  balance: H2HBalance;
  /** Piu recente per prima, al massimo otto. */
  timeline: ResultDot[];
  streaks: Streak[];
  repeatedScorelines: RepeatedScoreline[];
  /** Media 0..1 delle continuita disponibili. Null se nessuna. */
  continuityIndex: number | null;
};

const TIMELINE_CAP = 8;
const MIN_STREAK = 2;

const dotOf = (meeting: OrientedMeeting): ResultDot => {
  if (meeting.goalsFor > meeting.goalsAgainst) return 'W';
  if (meeting.goalsFor < meeting.goalsAgainst) return 'L';
  return 'D';
};

const leadingRun = (dots: ResultDot[], predicate: (dot: ResultDot) => boolean): number => {
  let run = 0;
  for (const dot of dots) {
    if (!predicate(dot)) break;
    run += 1;
  }
  return run;
};

/** Ordina dalla sfida piu recente alla piu vecchia. */
const byDateDesc = (a: OrientedMeeting, b: OrientedMeeting): number =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export function computeSummary(model: HeadToHeadModel): H2HSummary {
  const oriented = model.meetings
    .map((meeting) => orientMeeting(meeting, model.orientation))
    .sort(byDateDesc);

  const dots = oriented.map(dotOf);

  const balance: H2HBalance = {
    homeWins: dots.filter((dot) => dot === 'W').length,
    draws: dots.filter((dot) => dot === 'D').length,
    awayWins: dots.filter((dot) => dot === 'L').length,
    meetings: oriented.length,
    seasons: new Set(
      oriented.map((meeting) => meeting.seasonName).filter((name): name is string => Boolean(name)),
    ).size,
  };

  const streaks: Streak[] = [];
  const homeWinRun = leadingRun(dots, (dot) => dot === 'W');
  const awayWinRun = leadingRun(dots, (dot) => dot === 'L');
  const unbeatenRun = leadingRun(dots, (dot) => dot !== 'L');
  const noDrawRun = leadingRun(dots, (dot) => dot !== 'D');

  if (homeWinRun >= MIN_STREAK) streaks.push({ kind: 'homeWins', length: homeWinRun });
  if (awayWinRun >= MIN_STREAK) streaks.push({ kind: 'awayWins', length: awayWinRun });
  if (unbeatenRun >= MIN_STREAK && unbeatenRun > homeWinRun) {
    streaks.push({ kind: 'homeUnbeaten', length: unbeatenRun });
  }
  if (noDrawRun >= MIN_STREAK) streaks.push({ kind: 'noDraw', length: noDrawRun });

  const scorelineCounts = new Map<string, number>();
  for (const meeting of oriented) {
    const key = `${meeting.goalsFor}-${meeting.goalsAgainst}`;
    scorelineCounts.set(key, (scorelineCounts.get(key) ?? 0) + 1);
  }

  const continuities = oriented
    .map((meeting) => meeting.continuity)
    .filter((value): value is number => value !== null);

  return {
    balance,
    timeline: dots.slice(0, TIMELINE_CAP),
    streaks,
    repeatedScorelines: [...scorelineCounts.entries()]
      .filter(([, count]) => count >= 2)
      .map(([scoreline, count]) => ({ scoreline, count }))
      .sort((a, b) => b.count - a.count),
    continuityIndex:
      continuities.length === 0
        ? null
        : continuities.reduce((acc, value) => acc + value, 0) / continuities.length,
  };
}

/** Restringe le sfide a quelle giocate nello stadio della partita in arrivo. Le baseline restano intatte. */
export function filterByVenue(model: HeadToHeadModel, onlyUpcomingVenue: boolean): HeadToHeadModel {
  if (!onlyUpcomingVenue) return model;
  return {
    ...model,
    meetings: model.meetings.filter(
      (meeting) => meeting.homeTeamId === model.orientation.homeTeamId,
    ),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/summary.test.ts`
Expected: PASS, 12 tests

- [ ] **Step 5: Export from the barrel and verify**

In `src/modules/match/upcoming/headtohead/index.ts`, add:

```ts
export { computeGoalTiming } from './utils/goalTiming';
export type { GoalTimingBand, GoalTimingSummary } from './utils/goalTiming';
export { computeSummary, filterByVenue } from './utils/summary';
export type { H2HBalance, H2HSummary, RepeatedScoreline, ResultDot, Streak } from './utils/summary';
```

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): header summary, streaks, venue split and repeated scorelines"
```

---

## Task 9: Supabase services

Four services, each doing one fetch job. They return domain types, never raw rows. `getSquadContinuity`
is the one with a subtlety: the "current squad" is every player who appears in a lineup for that club
in a fixture played within the last six months, per the spec.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/services/queryKeys.ts`
- Create: `src/modules/match/upcoming/headtohead/services/statColumns.ts`
- Create: `src/modules/match/upcoming/headtohead/services/getHeadToHeadMeetings.ts`
- Create: `src/modules/match/upcoming/headtohead/services/getHeadToHeadGoals.ts`
- Create: `src/modules/match/upcoming/headtohead/services/getSquadContinuity.ts`
- Create: `src/modules/match/upcoming/headtohead/services/getBaselineMatches.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/queryKeys.test.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts`

**Interfaces:**

- Consumes: `getSupabaseClient`, `SupabaseClientType` from `@/core/supabase`; domain types.
- Produces: `headToHeadMeetingsKey`, `headToHeadGoalsKey`, `headToHeadContinuityKey`, `headToHeadBaselineKey`; `getHeadToHeadMeetings`, `getHeadToHeadGoals`, `getSquadContinuity`, `getBaselineMatches`.

- [ ] **Step 1: Write the failing query-key test**

Create `src/modules/match/upcoming/headtohead/__tests__/queryKeys.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/queryKeys.test.ts
// Descrizione: Test delle chiavi TanStack Query del modulo.
// Responsabilita: Garantire chiavi stabili, namespaced e indipendenti dall ordine delle squadre.
// Utilizzo: Regressione su queryKeys.

import {
  headToHeadBaselineKey,
  headToHeadContinuityKey,
  headToHeadGoalsKey,
  headToHeadMeetingsKey,
} from '../services/queryKeys';

describe('chiavi del modulo headtohead', () => {
  it('sono tutte sotto lo stesso namespace', () => {
    const keys = [
      headToHeadMeetingsKey({ homeTeamId: '10', awayTeamId: '20' }),
      headToHeadGoalsKey({ fixtureIds: [1, 2] }),
      headToHeadContinuityKey({ fixtureIds: [1, 2], homeTeamId: '10', awayTeamId: '20' }),
      headToHeadBaselineKey({ homeTeamId: '10', awayTeamId: '20' }),
    ];
    for (const key of keys) {
      expect(key.slice(0, 3)).toEqual(['match', 'prematch', 'headtohead']);
    }
  });

  it('distingue le due squadre senza dipendere dall ordine di chiamata', () => {
    expect(headToHeadMeetingsKey({ homeTeamId: '10', awayTeamId: '20' })).not.toEqual(
      headToHeadMeetingsKey({ homeTeamId: '20', awayTeamId: '10' }),
    );
  });

  it('normalizza l ordine degli id partita', () => {
    expect(headToHeadGoalsKey({ fixtureIds: [3, 1, 2] })).toEqual(
      headToHeadGoalsKey({ fixtureIds: [1, 2, 3] }),
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/queryKeys.test.ts`
Expected: FAIL — `Cannot find module '../services/queryKeys'`

- [ ] **Step 3: Write the query keys**

Create `src/modules/match/upcoming/headtohead/services/queryKeys.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/queryKeys.ts
// Descrizione: Factory per le chiavi TanStack Query del modulo Testa a testa.
// Responsabilita: Generare chiavi stabili e tipizzate per caching e invalidation.
// Utilizzo: Usato dai hook di query e da invalidateQueries.

const ROOT = ['match', 'prematch', 'headtohead'] as const;

export type TeamPairParams = {
  homeTeamId: string;
  awayTeamId: string;
};

export type FixtureSetParams = {
  fixtureIds: number[];
};

const sortedIds = (ids: number[]): string => [...ids].sort((a, b) => a - b).join(',');

export const headToHeadMeetingsKey = (p: TeamPairParams) =>
  [...ROOT, 'meetings', p.homeTeamId, p.awayTeamId] as const;

export const headToHeadGoalsKey = (p: FixtureSetParams) =>
  [...ROOT, 'goals', sortedIds(p.fixtureIds)] as const;

export const headToHeadContinuityKey = (p: FixtureSetParams & TeamPairParams) =>
  [...ROOT, 'continuity', p.homeTeamId, p.awayTeamId, sortedIds(p.fixtureIds)] as const;

export const headToHeadBaselineKey = (p: TeamPairParams) =>
  [...ROOT, 'baseline', p.homeTeamId, p.awayTeamId] as const;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/queryKeys.test.ts`
Expected: PASS, 3 tests

- [ ] **Step 5: Write the shared statistics-column module**

Both fetching services read the same seventeen columns and map them the same way. That mapping lives
in one file so that adding a statistic later is a single edit.

Create `src/modules/match/upcoming/headtohead/services/statColumns.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/statColumns.ts
// Descrizione: Colonne di match_statistics e mapper verso il tipo di dominio.
// Responsabilita: Unico punto in cui si dichiara cosa leggiamo e come lo traduciamo.
// Utilizzo: Condiviso da getHeadToHeadMeetings e getBaselineMatches.

import type { H2HMeetingStats } from '../types/domain';

/** Riga grezza di match_statistics, ristretta alle colonne che chiediamo. */
export type StatRow = Record<string, number | null> & { fixture_id: number };

/** Lista pronta per .select() di PostgREST. */
export const STAT_COLUMNS = [
  'fixture_id',
  'possession_home',
  'possession_away',
  'corners_home',
  'corners_away',
  'shots_on_target_home',
  'shots_on_target_away',
  'fouls_home',
  'fouls_away',
  'yellow_cards_home',
  'yellow_cards_away',
  'red_cards_home',
  'red_cards_away',
  'big_chances_home',
  'big_chances_away',
  'dangerous_attacks_home',
  'dangerous_attacks_away',
].join(',');

/** Traduce una riga grezza nel tipo di dominio. Riga assente significa statistiche non disponibili. */
export const toStats = (row: StatRow | undefined): H2HMeetingStats | null => {
  if (!row) return null;
  return {
    possessionHome: row.possession_home ?? null,
    possessionAway: row.possession_away ?? null,
    cornersHome: row.corners_home ?? null,
    cornersAway: row.corners_away ?? null,
    shotsOnTargetHome: row.shots_on_target_home ?? null,
    shotsOnTargetAway: row.shots_on_target_away ?? null,
    foulsHome: row.fouls_home ?? null,
    foulsAway: row.fouls_away ?? null,
    yellowCardsHome: row.yellow_cards_home ?? null,
    yellowCardsAway: row.yellow_cards_away ?? null,
    redCardsHome: row.red_cards_home ?? null,
    redCardsAway: row.red_cards_away ?? null,
    bigChancesHome: row.big_chances_home ?? null,
    bigChancesAway: row.big_chances_away ?? null,
    dangerousAttacksHome: row.dangerous_attacks_home ?? null,
    dangerousAttacksAway: row.dangerous_attacks_away ?? null,
  };
};
```

- [ ] **Step 6: Write the meetings service**

Create `src/modules/match/upcoming/headtohead/services/getHeadToHeadMeetings.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/getHeadToHeadMeetings.ts
// Descrizione: Recupero delle sfide dirette gia giocate con le relative statistiche.
// Responsabilita: Interrogare fixtures, match_statistics, leagues e seasons e restituire H2HMeeting[].
// Utilizzo: Richiamato da useHeadToHeadMeetingsQuery.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { H2HMeeting } from '../types/domain';
import { STAT_COLUMNS, toStats, type StatRow } from './statColumns';

const SCOPE = 'Match.PreMatch.HeadToHead.Meetings';

/** Stati considerati conclusi. Allineati a quelli usati altrove nel modulo match. */
const FINISHED_STATUSES = ['FT', 'FT_PEN', 'AET'];

export type GetHeadToHeadMeetingsParams = {
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export async function getHeadToHeadMeetings(
  params: GetHeadToHeadMeetingsParams,
): Promise<H2HMeeting[]> {
  const client = params.client ?? getSupabaseClient();
  const home = Number(params.homeTeamId);
  const away = Number(params.awayTeamId);

  if (!Number.isFinite(home) || !Number.isFinite(away)) return [];

  const pairFilter = [
    `and(home_team_id.eq.${home},away_team_id.eq.${away})`,
    `and(home_team_id.eq.${away},away_team_id.eq.${home})`,
  ].join(',');

  const fixtures = await client
    .from('fixtures')
    .select(
      'id, date, league_id, season_id, home_team_id, away_team_id, score_home, score_away, ht_home, ht_away',
    )
    .or(pairFilter)
    .in('status', FINISHED_STATUSES)
    .not('score_home', 'is', null)
    .order('date', { ascending: false })
    .abortSignal(params.signal as AbortSignal);

  if (fixtures.error) {
    logger.warn(`${SCOPE}.FixturesError`, { message: fixtures.error.message });
    throw new Error(fixtures.error.message);
  }

  const rows = fixtures.data ?? [];
  if (rows.length === 0) return [];

  const fixtureIds = rows.map((row) => row.id);
  const leagueIds = [...new Set(rows.map((row) => row.league_id))];
  const seasonIds = [...new Set(rows.map((row) => row.season_id).filter(Boolean))] as number[];

  const [stats, leagues, seasons] = await Promise.all([
    client.from('match_statistics').select(STAT_COLUMNS).in('fixture_id', fixtureIds),
    client.from('leagues').select('id, name').in('id', leagueIds),
    seasonIds.length > 0
      ? client.from('seasons').select('id, name').in('id', seasonIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const statsById = new Map<number, StatRow>();
  for (const row of (stats.data ?? []) as StatRow[]) statsById.set(row.fixture_id, row);

  const leagueNameById = new Map<number, string>();
  for (const row of leagues.data ?? []) leagueNameById.set(row.id, row.name);

  const seasonNameById = new Map<number, string>();
  for (const row of seasons.data ?? []) seasonNameById.set(row.id, row.name);

  return rows.map((row) => ({
    fixtureId: row.id,
    date: row.date,
    leagueId: row.league_id,
    leagueName: leagueNameById.get(row.league_id) ?? null,
    seasonName: row.season_id ? (seasonNameById.get(row.season_id) ?? null) : null,
    homeTeamId: row.home_team_id,
    awayTeamId: row.away_team_id,
    scoreHome: row.score_home ?? 0,
    scoreAway: row.score_away ?? 0,
    htHome: row.ht_home ?? null,
    htAway: row.ht_away ?? null,
    stats: toStats(statsById.get(row.id)),
    goals: null,
    continuity: null,
  }));
}
```

- [ ] **Step 7: Write the goals service**

Create `src/modules/match/upcoming/headtohead/services/getHeadToHeadGoals.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/getHeadToHeadGoals.ts
// Descrizione: Recupero degli eventi gol per un insieme di partite.
// Responsabilita: Leggere events (goal, autogol, rigore) e raggrupparli per fixture.
// Utilizzo: Richiamato da useHeadToHeadGoalsQuery e dal calcolo della baseline temporale.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { H2HGoal } from '../types/domain';

const SCOPE = 'Match.PreMatch.HeadToHead.Goals';

/** 14 = gol, 15 = autogol, 16 = rigore realizzato. Copertura misurata al 95,8%. */
const GOAL_TYPES = [14, 15, 16];
const PENALTY_TYPE = 16;

export type GetHeadToHeadGoalsParams = {
  fixtureIds: number[];
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

/** Chiave: fixtureId. Valore: gol ordinati per minuto. Le partite senza righe restano assenti. */
export type GoalsByFixture = Map<number, H2HGoal[]>;

export async function getHeadToHeadGoals(
  params: GetHeadToHeadGoalsParams,
): Promise<GoalsByFixture> {
  const result: GoalsByFixture = new Map();
  if (params.fixtureIds.length === 0) return result;

  const client = params.client ?? getSupabaseClient();

  const events = await client
    .from('events')
    .select('fixture_id, type, minute, participant_id')
    .in('fixture_id', params.fixtureIds)
    .in('type', GOAL_TYPES)
    .order('minute', { ascending: true })
    .abortSignal(params.signal as AbortSignal);

  if (events.error) {
    logger.warn(`${SCOPE}.EventsError`, { message: events.error.message });
    throw new Error(events.error.message);
  }

  for (const row of events.data ?? []) {
    if (row.minute === null || row.participant_id === null) continue;
    const bucket = result.get(row.fixture_id) ?? [];
    bucket.push({
      minute: row.minute,
      teamId: row.participant_id,
      penalty: row.type === PENALTY_TYPE,
    });
    result.set(row.fixture_id, bucket);
  }

  return result;
}
```

- [ ] **Step 8: Write the failing continuity-service test**

Create `src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts
// Descrizione: Test del servizio di continuita rosa con client Supabase simulato.
// Responsabilita: Verificare il conteggio dei superstiti e l assenza di dato quando mancano le formazioni.
// Utilizzo: Regressione sul servizio getSquadContinuity.

import { getSquadContinuity } from '../services/getSquadContinuity';

type Row = Record<string, unknown>;

const makeClient = (lineups: Row[], recent: Row[]) => {
  let call = 0;
  const builder = (rows: Row[]) => {
    const chain: Record<string, unknown> = {};
    const self = () => chain;
    chain.select = self;
    chain.in = self;
    chain.gte = self;
    chain.abortSignal = () => Promise.resolve({ data: rows, error: null });
    chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
      resolve({ data: rows, error: null });
    return chain;
  };
  return {
    from: () => {
      call += 1;
      return builder(call === 1 ? lineups : recent);
    },
  } as never;
};

describe('getSquadContinuity()', () => {
  it('conta i giocatori ancora presenti nelle rose recenti', async () => {
    const lineups = [
      { fixture_id: 1, team_id: 10, player_id: 100 },
      { fixture_id: 1, team_id: 10, player_id: 101 },
      { fixture_id: 1, team_id: 20, player_id: 200 },
    ];
    const recent = [
      { team_id: 10, player_id: 100 },
      { team_id: 20, player_id: 200 },
    ];

    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client: makeClient(lineups, recent),
    });

    // casa: 1 su 2 = 0.5. trasferta: 1 su 1 = 1. media = 0.75
    expect(result.get(1)).toBeCloseTo(0.75, 6);
  });

  it('non riporta la partita quando mancano del tutto le formazioni', async () => {
    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client: makeClient([], []),
    });
    expect(result.has(1)).toBe(false);
  });

  it('restituisce una mappa vuota senza partite', async () => {
    const result = await getSquadContinuity({
      fixtureIds: [],
      homeTeamId: '10',
      awayTeamId: '20',
      client: makeClient([], []),
    });
    expect(result.size).toBe(0);
  });
});
```

- [ ] **Step 9: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts`
Expected: FAIL — `Cannot find module '../services/getSquadContinuity'`

- [ ] **Step 10: Write the continuity service**

Create `src/modules/match/upcoming/headtohead/services/getSquadContinuity.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/getSquadContinuity.ts
// Descrizione: Continuita di rosa delle sfide dirette.
// Responsabilita: Confrontare chi era schierato in ogni sfida con chi compare nelle rose recenti.
// Utilizzo: Richiamato da useHeadToHeadContinuityQuery, alimenta i pesi del motore delle costanti.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { meetingContinuity } from '../utils/continuity';

const SCOPE = 'Match.PreMatch.HeadToHead.Continuity';

/** Finestra che definisce la rosa attuale, come da spec di design. */
const RECENT_SQUAD_MONTHS = 6;

export type GetSquadContinuityParams = {
  fixtureIds: number[];
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

/** Chiave: fixtureId. Valore: continuita 0..1. Le partite senza formazioni restano assenti. */
export type ContinuityByFixture = Map<number, number>;

const monthsAgoIso = (months: number): string => {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString();
};

export async function getSquadContinuity(
  params: GetSquadContinuityParams,
): Promise<ContinuityByFixture> {
  const result: ContinuityByFixture = new Map();
  if (params.fixtureIds.length === 0) return result;

  const client = params.client ?? getSupabaseClient();
  const home = Number(params.homeTeamId);
  const away = Number(params.awayTeamId);

  const lineups = await client
    .from('lineups')
    .select('fixture_id, team_id, player_id')
    .in('fixture_id', params.fixtureIds)
    .in('team_id', [home, away]);

  if (lineups.error) {
    logger.warn(`${SCOPE}.LineupsError`, { message: lineups.error.message });
    throw new Error(lineups.error.message);
  }

  const recent = await client
    .from('lineups')
    .select('team_id, player_id, fixtures!inner(date)')
    .in('team_id', [home, away])
    .gte('fixtures.date', monthsAgoIso(RECENT_SQUAD_MONTHS));

  if (recent.error) {
    logger.warn(`${SCOPE}.RecentError`, { message: recent.error.message });
    throw new Error(recent.error.message);
  }

  const currentSquads = new Map<number, Set<number>>([
    [home, new Set()],
    [away, new Set()],
  ]);
  for (const row of recent.data ?? []) {
    currentSquads.get(row.team_id)?.add(row.player_id);
  }

  const fielded = new Map<number, Map<number, Set<number>>>();
  for (const row of lineups.data ?? []) {
    const perFixture = fielded.get(row.fixture_id) ?? new Map<number, Set<number>>();
    const perTeam = perFixture.get(row.team_id) ?? new Set<number>();
    perTeam.add(row.player_id);
    perFixture.set(row.team_id, perTeam);
    fielded.set(row.fixture_id, perFixture);
  }

  for (const [fixtureId, perFixture] of fielded.entries()) {
    const homePlayers = perFixture.get(home) ?? new Set<number>();
    const awayPlayers = perFixture.get(away) ?? new Set<number>();
    const homeSquad = currentSquads.get(home) ?? new Set<number>();
    const awaySquad = currentSquads.get(away) ?? new Set<number>();

    const homeStillIn = [...homePlayers].filter((id) => homeSquad.has(id)).length;
    const awayStillIn = [...awayPlayers].filter((id) => awaySquad.has(id)).length;

    const continuity = meetingContinuity(
      homeStillIn,
      homePlayers.size,
      awayStillIn,
      awayPlayers.size,
    );
    if (continuity !== null) result.set(fixtureId, continuity);
  }

  return result;
}
```

- [ ] **Step 11: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts`
Expected: PASS, 3 tests

- [ ] **Step 12: Write the baseline service**

Create `src/modules/match/upcoming/headtohead/services/getBaselineMatches.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/getBaselineMatches.ts
// Descrizione: Ultime dieci partite di ciascuna squadra nel ruolo che avra nella partita in arrivo.
// Responsabilita: Recuperare la forma recente casa/trasferta con le relative statistiche.
// Utilizzo: Richiamato da useHeadToHeadBaselineQuery, alimenta il confronto delle costanti.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { BaselineMatch } from '../types/domain';
import { STAT_COLUMNS, toStats, type StatRow } from './statColumns';

const SCOPE = 'Match.PreMatch.HeadToHead.Baseline';
const FINISHED_STATUSES = ['FT', 'FT_PEN', 'AET'];
const BASELINE_SIZE = 10;

export type GetBaselineMatchesParams = {
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export type BaselineMatchesResult = {
  home: BaselineMatch[];
  away: BaselineMatch[];
};

const fetchSide = async (
  client: SupabaseClientType,
  teamId: number,
  asHome: boolean,
  signal?: AbortSignal,
): Promise<BaselineMatch[]> => {
  const column = asHome ? 'home_team_id' : 'away_team_id';
  const fixtures = await client
    .from('fixtures')
    .select('id, date, score_home, score_away, ht_home, ht_away')
    .eq(column, teamId)
    .in('status', FINISHED_STATUSES)
    .not('score_home', 'is', null)
    .lt('date', new Date().toISOString())
    .order('date', { ascending: false })
    .limit(BASELINE_SIZE)
    .abortSignal(signal as AbortSignal);

  if (fixtures.error) {
    logger.warn(`${SCOPE}.FixturesError`, { message: fixtures.error.message, teamId, asHome });
    throw new Error(fixtures.error.message);
  }

  const rows = fixtures.data ?? [];
  if (rows.length === 0) return [];

  const stats = await client
    .from('match_statistics')
    .select(STAT_COLUMNS)
    .in(
      'fixture_id',
      rows.map((row) => row.id),
    );

  const statsById = new Map<number, StatRow>();
  for (const row of (stats.data ?? []) as StatRow[]) statsById.set(row.fixture_id, row);

  return rows.map((row) => ({
    fixtureId: row.id,
    date: row.date,
    teamWasHome: asHome,
    scoreHome: row.score_home ?? 0,
    scoreAway: row.score_away ?? 0,
    htHome: row.ht_home ?? null,
    htAway: row.ht_away ?? null,
    stats: toStats(statsById.get(row.id)),
    goals: null,
  }));
};

export async function getBaselineMatches(
  params: GetBaselineMatchesParams,
): Promise<BaselineMatchesResult> {
  const client = params.client ?? getSupabaseClient();
  const home = Number(params.homeTeamId);
  const away = Number(params.awayTeamId);

  if (!Number.isFinite(home) || !Number.isFinite(away)) return { home: [], away: [] };

  const [homeMatches, awayMatches] = await Promise.all([
    fetchSide(client, home, true, params.signal),
    fetchSide(client, away, false, params.signal),
  ]);

  return { home: homeMatches, away: awayMatches };
}
```

- [ ] **Step 13: Verify the module and commit**

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: all pass.

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): supabase services for meetings, goals, continuity and baseline"
```

---

## Task 10: Query hooks and orchestration

The hook is the only place that knows all four services exist. It assembles them into a single
`HeadToHeadModel` and hands that to the views, which never touch the network.

Goals and continuity depend on the meeting ids, so they wait for the meetings query. The baseline is
independent and runs in parallel from the start.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/services/queries.ts`
- Create: `src/modules/match/upcoming/headtohead/hooks/useHeadToHead.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/useHeadToHead.test.tsx`

**Interfaces:**

- Consumes: the four services and their key factories from Task 9.
- Produces: `useHeadToHead(params: UseHeadToHeadParams): UseHeadToHeadResult` where `UseHeadToHeadParams = { homeTeamId: string; awayTeamId: string; enabled?: boolean }` and `UseHeadToHeadResult = { model: HeadToHeadModel | null; isLoading: boolean; isError: boolean; error: Error | null }`.

- [ ] **Step 1: Write the failing test**

Create `src/modules/match/upcoming/headtohead/__tests__/useHeadToHead.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/useHeadToHead.test.tsx
// Descrizione: Test dell hook di orchestrazione del testa a testa.
// Responsabilita: Verificare assemblaggio del modello, innesto di gol e continuita, stati di caricamento.
// Utilizzo: Regressione su useHeadToHead.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useHeadToHead } from '../hooks/useHeadToHead';

jest.mock('../services/getHeadToHeadMeetings', () => ({
  getHeadToHeadMeetings: jest.fn(),
}));
jest.mock('../services/getHeadToHeadGoals', () => ({
  getHeadToHeadGoals: jest.fn(),
}));
jest.mock('../services/getSquadContinuity', () => ({
  getSquadContinuity: jest.fn(),
}));
jest.mock('../services/getBaselineMatches', () => ({
  getBaselineMatches: jest.fn(),
}));

import { getBaselineMatches } from '../services/getBaselineMatches';
import { getHeadToHeadGoals } from '../services/getHeadToHeadGoals';
import { getHeadToHeadMeetings } from '../services/getHeadToHeadMeetings';
import { getSquadContinuity } from '../services/getSquadContinuity';

const meetingsMock = getHeadToHeadMeetings as jest.Mock;
const goalsMock = getHeadToHeadGoals as jest.Mock;
const continuityMock = getSquadContinuity as jest.Mock;
const baselineMock = getBaselineMatches as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const baseMeeting = {
  fixtureId: 1,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: 10,
  awayTeamId: 20,
  scoreHome: 3,
  scoreAway: 1,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
  continuity: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  meetingsMock.mockResolvedValue([baseMeeting]);
  goalsMock.mockResolvedValue(new Map([[1, [{ minute: 47, teamId: 10, penalty: false }]]]));
  continuityMock.mockResolvedValue(new Map([[1, 0.8]]));
  baselineMock.mockResolvedValue({ home: [], away: [] });
});

describe('useHeadToHead()', () => {
  it('innesta gol e continuita nelle sfide', async () => {
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());

    const meeting = result.current.model?.meetings[0];
    expect(meeting?.goals).toEqual([{ minute: 47, teamId: 10, penalty: false }]);
    expect(meeting?.continuity).toBe(0.8);
    expect(result.current.model?.orientation).toEqual({ homeTeamId: 10, awayTeamId: 20 });
  });

  it('lascia goals a null quando gli eventi non coprono la sfida', async () => {
    goalsMock.mockResolvedValue(new Map());
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());
    expect(result.current.model?.meetings[0]?.goals).toBeNull();
  });

  it('lascia continuity a null quando le formazioni mancano', async () => {
    continuityMock.mockResolvedValue(new Map());
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());
    expect(result.current.model?.meetings[0]?.continuity).toBeNull();
  });

  it('produce un modello vuoto ma valido senza precedenti', async () => {
    meetingsMock.mockResolvedValue([]);
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.model?.meetings).toEqual([]);
    expect(goalsMock).not.toHaveBeenCalled();
  });

  it('espone l errore delle sfide', async () => {
    meetingsMock.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('boom');
  });

  it('non parte senza identificativi squadra', () => {
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '', awayTeamId: '' }), {
      wrapper,
    });
    expect(meetingsMock).not.toHaveBeenCalled();
    expect(result.current.model).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/useHeadToHead.test.tsx`
Expected: FAIL — `Cannot find module '../hooks/useHeadToHead'`

- [ ] **Step 3: Write the query hooks**

Create `src/modules/match/upcoming/headtohead/services/queries.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/services/queries.ts
// Descrizione: Hook TanStack Query per i quattro servizi del testa a testa.
// Responsabilita: Incapsulare chiavi, cache e abilitazione condizionale.
// Utilizzo: Consumati esclusivamente da useHeadToHead.

import { useQuery } from '@tanstack/react-query';

import type { BaselineMatchesResult } from './getBaselineMatches';
import { getBaselineMatches } from './getBaselineMatches';
import type { GoalsByFixture } from './getHeadToHeadGoals';
import { getHeadToHeadGoals } from './getHeadToHeadGoals';
import { getHeadToHeadMeetings } from './getHeadToHeadMeetings';
import type { ContinuityByFixture } from './getSquadContinuity';
import { getSquadContinuity } from './getSquadContinuity';
import {
  headToHeadBaselineKey,
  headToHeadContinuityKey,
  headToHeadGoalsKey,
  headToHeadMeetingsKey,
} from './queryKeys';

import type { H2HMeeting } from '../types/domain';

/** Lo storico cambia solo quando finisce una partita: cache lunga. */
const LONG_STALE = 30 * 60_000;
const LONG_GC = 60 * 60_000;

type PairParams = { homeTeamId: string; awayTeamId: string; enabled?: boolean };

export function useHeadToHeadMeetingsQuery(params: PairParams) {
  const { enabled = true, homeTeamId, awayTeamId } = params;
  return useQuery<H2HMeeting[], Error>({
    queryKey: headToHeadMeetingsKey({ homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getHeadToHeadMeetings({ homeTeamId, awayTeamId, signal }),
    staleTime: LONG_STALE,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(homeTeamId && awayTeamId),
  });
}

export function useHeadToHeadGoalsQuery(params: { fixtureIds: number[]; enabled?: boolean }) {
  const { enabled = true, fixtureIds } = params;
  return useQuery<GoalsByFixture, Error>({
    queryKey: headToHeadGoalsKey({ fixtureIds }),
    queryFn: ({ signal }: { signal: AbortSignal }) => getHeadToHeadGoals({ fixtureIds, signal }),
    staleTime: LONG_STALE,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && fixtureIds.length > 0,
  });
}

export function useHeadToHeadContinuityQuery(params: PairParams & { fixtureIds: number[] }) {
  const { enabled = true, fixtureIds, homeTeamId, awayTeamId } = params;
  return useQuery<ContinuityByFixture, Error>({
    queryKey: headToHeadContinuityKey({ fixtureIds, homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getSquadContinuity({ fixtureIds, homeTeamId, awayTeamId, signal }),
    staleTime: LONG_STALE,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && fixtureIds.length > 0 && Boolean(homeTeamId && awayTeamId),
  });
}

export function useHeadToHeadBaselineQuery(params: PairParams) {
  const { enabled = true, homeTeamId, awayTeamId } = params;
  return useQuery<BaselineMatchesResult, Error>({
    queryKey: headToHeadBaselineKey({ homeTeamId, awayTeamId }),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getBaselineMatches({ homeTeamId, awayTeamId, signal }),
    staleTime: 10 * 60_000,
    gcTime: LONG_GC,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(homeTeamId && awayTeamId),
  });
}
```

- [ ] **Step 4: Write the orchestration hook**

Create `src/modules/match/upcoming/headtohead/hooks/useHeadToHead.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/hooks/useHeadToHead.ts
// Descrizione: Orchestratore che assembla il modello di dominio del testa a testa.
// Responsabilita: Coordinare le quattro query e innestare gol e continuita nelle sfide.
// Utilizzo: Unico punto di accesso ai dati per le views del modulo.

import { useMemo } from 'react';

import {
  useHeadToHeadBaselineQuery,
  useHeadToHeadContinuityQuery,
  useHeadToHeadGoalsQuery,
  useHeadToHeadMeetingsQuery,
} from '../services/queries';
import type { HeadToHeadModel } from '../types/domain';

export type UseHeadToHeadParams = {
  homeTeamId: string;
  awayTeamId: string;
  enabled?: boolean;
};

export type UseHeadToHeadResult = {
  model: HeadToHeadModel | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
};

export function useHeadToHead(params: UseHeadToHeadParams): UseHeadToHeadResult {
  const { homeTeamId, awayTeamId, enabled = true } = params;
  const active = enabled && Boolean(homeTeamId && awayTeamId);

  const meetings = useHeadToHeadMeetingsQuery({ homeTeamId, awayTeamId, enabled: active });
  const baseline = useHeadToHeadBaselineQuery({ homeTeamId, awayTeamId, enabled: active });

  const fixtureIds = useMemo(
    () => (meetings.data ?? []).map((meeting) => meeting.fixtureId),
    [meetings.data],
  );

  const goals = useHeadToHeadGoalsQuery({ fixtureIds, enabled: active });
  const continuity = useHeadToHeadContinuityQuery({
    fixtureIds,
    homeTeamId,
    awayTeamId,
    enabled: active,
  });

  const model = useMemo<HeadToHeadModel | null>(() => {
    if (!active || !meetings.data) return null;

    const goalsByFixture = goals.data;
    const continuityByFixture = continuity.data;

    return {
      orientation: { homeTeamId: Number(homeTeamId), awayTeamId: Number(awayTeamId) },
      meetings: meetings.data.map((meeting) => ({
        ...meeting,
        goals: goalsByFixture?.get(meeting.fixtureId) ?? null,
        continuity: continuityByFixture?.get(meeting.fixtureId) ?? null,
      })),
      homeBaseline: baseline.data?.home ?? [],
      awayBaseline: baseline.data?.away ?? [],
    };
  }, [active, awayTeamId, baseline.data, continuity.data, goals.data, homeTeamId, meetings.data]);

  const hasMeetings = (meetings.data?.length ?? 0) > 0;

  return {
    model,
    isLoading:
      meetings.isLoading ||
      baseline.isLoading ||
      (hasMeetings && (goals.isLoading || continuity.isLoading)),
    isError: meetings.isError || baseline.isError,
    error: (meetings.error ?? baseline.error) as Error | null,
  };
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/useHeadToHead.test.tsx`
Expected: PASS, 6 tests

- [ ] **Step 6: Export from the barrel and commit**

In `src/modules/match/upcoming/headtohead/index.ts`, add:

```ts
export { useHeadToHead } from './hooks/useHeadToHead';
export type { UseHeadToHeadParams, UseHeadToHeadResult } from './hooks/useHeadToHead';
```

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: all pass.

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): query hooks and model orchestration"
```

---

## Task 11: Presentational components

Six components, all dumb: they receive computed values and render them. No hooks beyond
`useAppTheme` and `useMemo` for styles, no network, no engine calls.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/ConstantCard.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/ConstantsSection.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/GoalTimingCard.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/MeetingRow.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/AveragesSection.tsx`
- Test: `src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx`
- Test: `src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx`
- Test: `src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx`
- Test: `src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx`

**Interfaces:**

- Consumes: `H2HSummary`, `ResultDot` from `utils/summary`; `ConstantsResult`, `EvaluatedCandidate` from `types/constants`; `GoalTimingSummary` from `utils/goalTiming`; `mh` from `i18n/register`.
- Produces: the six components with the prop shapes given in each step below.

- [ ] **Step 1: Write the failing ConstantCard test**

Create `src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx
// Descrizione: Test della card di una singola costante.
// Responsabilita: Verificare frazione, percentuali, barra baseline ed etichetta di affidabilita.
// Utilizzo: Regressione sul componente ConstantCard.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantCard } from '../components/ConstantCard';
import type { EvaluatedCandidate } from '../types/constants';

const candidate: EvaluatedCandidate = {
  predicateId: 'home_scores_2plus',
  labelKey: 'predicates.homeScores2Plus',
  family: 'classic',
  sample: 6,
  hits: 6,
  weightedRate: 1,
  baselineRate: 0.8,
  delta: 0.2,
  admitted: true,
  label: 'unconfirmed',
};

describe('<ConstantCard />', () => {
  it('mostra la frazione grezza e la percentuale pesata', () => {
    render(<ConstantCard candidate={candidate} label="Real segna 2+" />);
    expect(screen.getByTestId('headtohead.constant.home_scores_2plus')).toBeTruthy();
    expect(screen.getByText('6/6')).toBeTruthy();
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('mostra la baseline arrotondata', () => {
    render(<ConstantCard candidate={candidate} label="Real segna 2+" />);
    expect(screen.getByTestId('headtohead.constant.baseline.home_scores_2plus')).toBeTruthy();
  });

  it('omette la barra baseline quando manca il riferimento', () => {
    render(
      <ConstantCard
        candidate={{ ...candidate, baselineRate: null, delta: null }}
        label="Real segna 2+"
      />,
    );
    expect(screen.queryByTestId('headtohead.constant.baseline.home_scores_2plus')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx`
Expected: FAIL — `Cannot find module '../components/ConstantCard'`

- [ ] **Step 3: Write ConstantCard**

Create `src/modules/match/upcoming/headtohead/components/ConstantCard.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/ConstantCard.tsx
// Descrizione: Card di un singolo andamento ricorrente.
// Responsabilita: Mostrare frazione, tasso pesato e confronto con la baseline. Nessuna logica.
// Utilizzo: Renderizzata da ConstantsSection.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { EvaluatedCandidate } from '../types/constants';

export type ConstantCardProps = {
  candidate: EvaluatedCandidate;
  /** Etichetta gia tradotta e interpolata con i nomi squadra. */
  label: string;
};

const asPercent = (rate: number): string => `${Math.round(rate * 100)}%`;

export function ConstantCard({ candidate, label }: ConstantCardProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          marginBottom: theme.spacing.sm,
          padding: theme.spacing.md,
        },
        headerRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
        label: { color: theme.colors.textPrimary, flexShrink: 1 },
        fraction: { color: theme.colors.textPrimary, marginLeft: theme.spacing.sm },
        track: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.sm,
          height: 6,
          marginBottom: theme.spacing.xs,
          overflow: 'hidden',
        },
        h2hFill: { backgroundColor: theme.colors.info, height: '100%' },
        baselineFill: { backgroundColor: theme.colors.textMuted, height: '100%' },
        footer: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: theme.spacing.xs,
        },
        muted: { color: theme.colors.textMuted },
      }) as const,
    [theme],
  );

  const baseline = candidate.baselineRate;
  const badge =
    candidate.label === 'clearSignal'
      ? mh('constants.clearSignal', 'Segnale netto')
      : mh('constants.unconfirmed', 'Da confermare');

  return (
    <View style={styles.root} testID={`headtohead.constant.${candidate.predicateId}`}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.fraction}>{`${candidate.hits}/${candidate.sample}`}</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.h2hFill, { width: `${Math.round(candidate.weightedRate * 100)}%` }]} />
      </View>

      {baseline !== null ? (
        <View style={styles.track} testID={`headtohead.constant.baseline.${candidate.predicateId}`}>
          <View style={[styles.baselineFill, { width: `${Math.round(baseline * 100)}%` }]} />
        </View>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.muted}>
          {baseline === null
            ? badge
            : mh('constants.baseline', 'forma attuale {{value}}%', {
                value: Math.round(baseline * 100),
              })}
        </Text>
        <Text style={styles.muted}>{asPercent(candidate.weightedRate)}</Text>
      </View>
    </View>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx`
Expected: PASS, 3 tests

- [ ] **Step 5: Write the failing ConstantsSection test**

Create `src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx
// Descrizione: Test della sezione delle costanti.
// Responsabilita: Verificare denominatore, stato senza candidati e soppressione sotto soglia.
// Utilizzo: Regressione sul componente ConstantsSection.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantsSection } from '../components/ConstantsSection';
import type { ConstantsResult } from '../types/constants';

const empty: ConstantsResult = {
  constants: [],
  admittedCount: 0,
  checkedCount: 14,
  suppressed: false,
};

describe('<ConstantsSection />', () => {
  it('non renderizza nulla quando la sezione e soppressa', () => {
    render(
      <ConstantsSection
        result={{ ...empty, suppressed: true }}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.queryByTestId('headtohead.constants')).toBeNull();
  });

  it('mostra lo stato senza andamenti netti', () => {
    render(<ConstantsSection result={empty} homeTeamName="Real" awayTeamName="Villarreal" />);
    expect(screen.getByTestId('headtohead.constants.none')).toBeTruthy();
  });

  it('mostra il denominatore dei candidati verificati', () => {
    const result: ConstantsResult = {
      ...empty,
      admittedCount: 1,
      constants: [
        {
          predicateId: 'home_scores_2plus',
          labelKey: 'predicates.homeScores2Plus',
          family: 'classic',
          sample: 6,
          hits: 6,
          weightedRate: 1,
          baselineRate: 0.8,
          delta: 0.2,
          admitted: true,
          label: 'unconfirmed',
        },
      ],
    };
    render(<ConstantsSection result={result} homeTeamName="Real" awayTeamName="Villarreal" />);
    expect(screen.getByTestId('headtohead.constants.denominator')).toBeTruthy();
    expect(screen.getByTestId('headtohead.constant.home_scores_2plus')).toBeTruthy();
  });
});
```

- [ ] **Step 6: Write ConstantsSection**

Create `src/modules/match/upcoming/headtohead/components/ConstantsSection.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/ConstantsSection.tsx
// Descrizione: Sezione degli andamenti ricorrenti.
// Responsabilita: Comporre le card, mostrare il denominatore e gestire soppressione e stato vuoto.
// Utilizzo: Renderizzata da entrambe le views.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { ConstantsResult } from '../types/constants';
import { ConstantCard } from './ConstantCard';

export type ConstantsSectionProps = {
  result: ConstantsResult;
  homeTeamName: string;
  awayTeamName: string;
};

export function ConstantsSection({ result, homeTeamName, awayTeamName }: ConstantsSectionProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        muted: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
      }) as const,
    [theme],
  );

  if (result.suppressed) return null;

  return (
    <View style={styles.root} testID="headtohead.constants">
      <Text style={styles.title}>{mh('constants.title', 'Le costanti')}</Text>

      {result.constants.length === 0 ? (
        <Text style={styles.muted} testID="headtohead.constants.none">
          {mh('constants.none', 'Nessun andamento abbastanza netto in queste sfide')}
        </Text>
      ) : (
        result.constants.map((candidate) => (
          <ConstantCard
            key={candidate.predicateId}
            candidate={candidate}
            label={mh(candidate.labelKey, candidate.predicateId, {
              home: homeTeamName,
              away: awayTeamName,
            })}
          />
        ))
      )}

      <Text style={styles.muted} testID="headtohead.constants.denominator">
        {mh('constants.denominator', '{{admitted}} andamenti netti su {{checked}} verificati', {
          admitted: result.admittedCount,
          checked: result.checkedCount,
        })}
      </Text>
    </View>
  );
}
```

- [ ] **Step 7: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx`
Expected: PASS, 3 tests

- [ ] **Step 8: Write the failing header test**

Create `src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx
// Descrizione: Test dell intestazione del testa a testa.
// Responsabilita: Verificare bilancio, pallini, indice di continuita e commutatore campo.
// Utilizzo: Regressione sul componente H2HHeaderCard.

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { H2HHeaderCard } from '../components/H2HHeaderCard';
import type { H2HSummary } from '../utils/summary';

const summary: H2HSummary = {
  balance: { homeWins: 5, draws: 1, awayWins: 0, meetings: 6, seasons: 3 },
  timeline: ['W', 'W', 'W', 'W', 'D', 'W'],
  streaks: [{ kind: 'homeWins', length: 2 }],
  repeatedScorelines: [],
  continuityIndex: 0.72,
};

describe('<H2HHeaderCard />', () => {
  it('mostra il bilancio', () => {
    render(
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.getByText('5-1-0')).toBeTruthy();
  });

  it('renderizza un pallino per sfida', () => {
    render(
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.getAllByTestId(/^headtohead\.header\.dot\./)).toHaveLength(6);
  });

  it('notifica il cambio di filtro campo', () => {
    const onToggleVenue = jest.fn();
    render(
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={false}
        onToggleVenue={onToggleVenue}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
    expect(onToggleVenue).toHaveBeenCalledWith(true);
  });

  it('omette l indice di continuita quando non disponibile', () => {
    render(
      <H2HHeaderCard
        summary={{ ...summary, continuityIndex: null }}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.queryByTestId('headtohead.header.continuity')).toBeNull();
  });
});
```

- [ ] **Step 9: Write H2HHeaderCard**

Create `src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx
// Descrizione: Intestazione del testa a testa con bilancio, pallini, strisce e filtro campo.
// Responsabilita: Rendere leggibile a colpo d occhio lo stato della sfida. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views.

import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { H2HSummary, ResultDot } from '../utils/summary';

export type H2HHeaderCardProps = {
  summary: H2HSummary;
  onlyUpcomingVenue: boolean;
  onToggleVenue: (value: boolean) => void;
  homeTeamName: string;
  awayTeamName: string;
};

export function H2HHeaderCard({
  summary,
  onlyUpcomingVenue,
  onToggleVenue,
  homeTeamName,
  awayTeamName,
}: H2HHeaderCardProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.md,
          marginBottom: theme.spacing.lg,
          padding: theme.spacing.md,
        },
        balanceRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
        teamName: { color: theme.colors.textSecondary, flexShrink: 1 },
        balance: { color: theme.colors.textPrimary },
        dotsRow: {
          flexDirection: 'row',
          justifyContent: 'center',
          marginBottom: theme.spacing.sm,
        },
        dot: {
          alignItems: 'center',
          borderRadius: theme.radius.pill,
          height: 20,
          justifyContent: 'center',
          marginHorizontal: 2,
          width: 20,
        },
        dotText: { color: theme.colors.white },
        meta: { color: theme.colors.textMuted, textAlign: 'center' },
        venueRow: { flexDirection: 'row', marginTop: theme.spacing.sm },
        venueButton: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: 1,
          flex: 1,
          paddingVertical: theme.spacing.xs,
        },
        venueButtonActive: { backgroundColor: theme.colors.accentSoft },
        venueText: { color: theme.colors.textSecondary, textAlign: 'center' },
      }) as const,
    [theme],
  );

  const dotColour = (dot: ResultDot): string => {
    if (dot === 'W') return theme.colors.success;
    if (dot === 'L') return theme.colors.danger;
    return theme.colors.textMuted;
  };

  const { balance } = summary;

  return (
    <View style={styles.root} testID="headtohead.header">
      <View style={styles.balanceRow}>
        <Text style={styles.teamName} numberOfLines={1}>
          {homeTeamName}
        </Text>
        <Text style={styles.balance}>
          {`${balance.homeWins}-${balance.draws}-${balance.awayWins}`}
        </Text>
        <Text style={styles.teamName} numberOfLines={1}>
          {awayTeamName}
        </Text>
      </View>

      <View style={styles.dotsRow}>
        {summary.timeline.map((dot, index) => (
          <View
            key={`${dot}-${index}`}
            style={[styles.dot, { backgroundColor: dotColour(dot) }]}
            testID={`headtohead.header.dot.${index}`}
          >
            <Text style={styles.dotText}>{dot}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.meta}>
        {`${mh('header.meetings', '{{count}} sfide', { count: balance.meetings })} · ${mh(
          'header.seasons',
          '{{count}} stagioni',
          { count: balance.seasons },
        )}`}
      </Text>

      {summary.continuityIndex !== null ? (
        <Text style={styles.meta} testID="headtohead.header.continuity">
          {`${mh('header.continuity', 'Continuità rose')} ${Math.round(
            summary.continuityIndex * 100,
          )}%`}
        </Text>
      ) : null}

      <View style={styles.venueRow}>
        <Pressable
          onPress={() => onToggleVenue(false)}
          style={[styles.venueButton, !onlyUpcomingVenue ? styles.venueButtonActive : null]}
          testID="headtohead.header.venue.all"
        >
          <Text style={styles.venueText}>{mh('header.venueAll', 'Tutte')}</Text>
        </Pressable>
        <Pressable
          onPress={() => onToggleVenue(true)}
          style={[styles.venueButton, onlyUpcomingVenue ? styles.venueButtonActive : null]}
          testID="headtohead.header.venue.this"
        >
          <Text style={styles.venueText}>{mh('header.venueThis', 'Solo qui')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
```

- [ ] **Step 10: Write the failing GoalTimingCard test**

Create `src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx
// Descrizione: Test del blocco "quando si sblocca".
// Responsabilita: Verificare le tre caselle, le sei fasce e la dichiarazione di copertura.
// Utilizzo: Regressione sul componente GoalTimingCard.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { GoalTimingCard } from '../components/GoalTimingCard';
import type { GoalTimingSummary } from '../utils/goalTiming';

const summary: GoalTimingSummary = {
  covered: 6,
  total: 6,
  firstGoalMinute: 26,
  openedByHome: 5,
  openedByAway: 1,
  goallessHalfTime: 2,
  goallessHalfTimeSample: 6,
  bands: [
    { from: 1, to: 15, goals: 3, share: 0.125 },
    { from: 16, to: 30, goals: 4, share: 0.167 },
    { from: 31, to: 45, goals: 4, share: 0.167 },
    { from: 46, to: 60, goals: 6, share: 0.25 },
    { from: 61, to: 75, goals: 5, share: 0.208 },
    { from: 76, to: 90, goals: 2, share: 0.083 },
  ],
  firstHalfGoals: 11,
  secondHalfGoals: 13,
};

describe('<GoalTimingCard />', () => {
  it('mostra il minuto medio del primo gol', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    expect(screen.getByText("26'")).toBeTruthy();
  });

  it('renderizza sei fasce', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    expect(screen.getAllByTestId(/^headtohead\.timing\.band\./)).toHaveLength(6);
  });

  it('dichiara la copertura quando non tutte le sfide hanno eventi', () => {
    render(<GoalTimingCard summary={{ ...summary, covered: 4 }} homeTeamName="Real" />);
    expect(screen.getByTestId('headtohead.timing.coverage')).toBeTruthy();
  });

  it('non dichiara la copertura quando e completa', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    expect(screen.queryByTestId('headtohead.timing.coverage')).toBeNull();
  });

  it('non renderizza nulla senza sfide coperte', () => {
    render(<GoalTimingCard summary={{ ...summary, covered: 0 }} homeTeamName="Real" />);
    expect(screen.queryByTestId('headtohead.timing')).toBeNull();
  });
});
```

- [ ] **Step 11: Write GoalTimingCard**

Create `src/modules/match/upcoming/headtohead/components/GoalTimingCard.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/GoalTimingCard.tsx
// Descrizione: Blocco "quando si sblocca" della vista classica.
// Responsabilita: Mostrare primo gol, chi sblocca, 0-0 all intervallo e le sei fasce. Nessuna logica.
// Utilizzo: Renderizzata dalla sola ClassicHeadToHeadView.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { GoalTimingSummary } from '../utils/goalTiming';

export type GoalTimingCardProps = {
  summary: GoalTimingSummary;
  homeTeamName: string;
};

const BAR_MAX_HEIGHT = 90;

export function GoalTimingCard({ summary, homeTeamName }: GoalTimingCardProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        tilesRow: { flexDirection: 'row', marginBottom: theme.spacing.md },
        tile: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.sm,
          flex: 1,
          marginHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
        },
        tileValue: { color: theme.colors.textPrimary },
        tileLabel: { color: theme.colors.textSecondary, textAlign: 'center' },
        bandsRow: {
          alignItems: 'flex-end',
          flexDirection: 'row',
          height: BAR_MAX_HEIGHT,
        },
        bandColumn: { flex: 1, marginHorizontal: 2 },
        bandBar: { backgroundColor: theme.colors.info, borderRadius: theme.radius.sm },
        labelsRow: { flexDirection: 'row', marginTop: theme.spacing.xs },
        bandLabel: { color: theme.colors.textMuted, flex: 1, textAlign: 'center' },
        muted: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
      }) as const,
    [theme],
  );

  if (summary.covered === 0) return null;

  const maxShare = Math.max(...summary.bands.map((band) => band.share), 0.0001);

  return (
    <View style={styles.root} testID="headtohead.timing">
      <Text style={styles.title}>{mh('timing.title', 'Quando si sblocca')}</Text>

      <View style={styles.tilesRow}>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>
            {summary.firstGoalMinute === null ? '—' : `${summary.firstGoalMinute}'`}
          </Text>
          <Text style={styles.tileLabel}>{mh('timing.firstGoal', 'primo gol in media')}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>{`${summary.openedByHome}/${summary.covered}`}</Text>
          <Text style={styles.tileLabel}>
            {`${mh('timing.opener', 'sblocca')} ${homeTeamName}`}
          </Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>
            {`${summary.goallessHalfTime}/${summary.goallessHalfTimeSample}`}
          </Text>
          <Text style={styles.tileLabel}>
            {mh('timing.goallessHalfTime', '0-0 all’intervallo')}
          </Text>
        </View>
      </View>

      <View style={styles.bandsRow}>
        {summary.bands.map((band) => (
          <View
            key={`${band.from}-${band.to}`}
            style={styles.bandColumn}
            testID={`headtohead.timing.band.${band.from}`}
          >
            <View
              style={[
                styles.bandBar,
                { height: Math.max(2, Math.round((band.share / maxShare) * BAR_MAX_HEIGHT)) },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={styles.labelsRow}>
        {summary.bands.map((band) => (
          <Text key={`label-${band.from}`} style={styles.bandLabel}>
            {`${band.from}-${band.to}`}
          </Text>
        ))}
      </View>

      {summary.covered < summary.total ? (
        <Text style={styles.muted} testID="headtohead.timing.coverage">
          {mh('timing.coverage', 'calcolato su {{covered}} sfide su {{total}}', {
            covered: summary.covered,
            total: summary.total,
          })}
        </Text>
      ) : null}
    </View>
  );
}
```

- [ ] **Step 12: Write MeetingRow**

Create `src/modules/match/upcoming/headtohead/components/MeetingRow.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/MeetingRow.tsx
// Descrizione: Riga di una sfida nella lista, con dati dipendenti dalla famiglia di mercato.
// Responsabilita: Mostrare data, competizione, dati di riga e indicatore di rilevanza. Nessuna logica.
// Utilizzo: Renderizzata dalla lista sfide di entrambe le views.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { ConstantFamily } from '../types/constants';
import type { OrientedMeeting } from '../utils/orient';

export type MeetingRowProps = {
  meeting: OrientedMeeting;
  family: ConstantFamily;
};

const shortDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()}/${date.getMonth() + 1}/${String(date.getFullYear()).slice(2)}`;
};

const dash = (value: number | null): string => (value === null ? '—' : String(value));

export function MeetingRow({ meeting, family }: MeetingRowProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: {
          alignItems: 'center',
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          paddingVertical: theme.spacing.sm,
        },
        left: { flex: 1 },
        date: { color: theme.colors.textSecondary },
        competition: { color: theme.colors.textMuted },
        right: { alignItems: 'flex-end' },
        value: { color: theme.colors.textPrimary },
        relevance: { color: theme.colors.textMuted },
      }) as const,
    [theme],
  );

  const primary =
    family === 'classic'
      ? `${meeting.goalsFor}-${meeting.goalsAgainst}`
      : `${dash(meeting.cornersFor)}-${dash(meeting.cornersAgainst)}`;

  const secondary =
    family === 'classic'
      ? meeting.htFor === null || meeting.htAgainst === null
        ? ''
        : `(${meeting.htFor}-${meeting.htAgainst})`
      : `${dash(meeting.shotsOnTargetFor)}-${dash(meeting.shotsOnTargetAgainst)} · ${dash(
          meeting.cardsTotal,
        )}`;

  return (
    <View style={styles.root} testID={`headtohead.meeting.${meeting.fixtureId}`}>
      <View style={styles.left}>
        <Text style={styles.date}>{shortDate(meeting.date)}</Text>
        <Text style={styles.competition} numberOfLines={1}>
          {meeting.leagueName ?? ''}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.value}>{`${primary} ${secondary}`.trim()}</Text>
        {meeting.continuity !== null ? (
          <Text
            style={styles.relevance}
            testID={`headtohead.meeting.relevance.${meeting.fixtureId}`}
          >
            {`${Math.round(meeting.continuity * 100)}%`}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
```

- [ ] **Step 13: Write AveragesSection**

Create `src/modules/match/upcoming/headtohead/components/AveragesSection.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/AveragesSection.tsx
// Descrizione: Griglia delle medie a confronto con la baseline.
// Responsabilita: Renderizzare righe etichetta/valore/baseline gia calcolate. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views con righe diverse per famiglia.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';

export type AverageRow = {
  id: string;
  label: string;
  /** Valore negli scontri diretti, gia formattato. */
  value: string;
  /** Valore di riferimento dalla forma recente, gia formattato. Null se non calcolabile. */
  baseline: string | null;
};

export type AveragesSectionProps = {
  rows: AverageRow[];
  /** Avviso sul campione, mostrato quando le sfide sono poche. Null per ometterlo. */
  sampleNote?: string | null;
};

export function AveragesSection({ rows, sampleNote = null }: AveragesSectionProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        row: {
          alignItems: 'center',
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingVertical: theme.spacing.sm,
        },
        label: { color: theme.colors.textSecondary, flex: 1 },
        value: { color: theme.colors.textPrimary },
        baseline: { color: theme.colors.textMuted, marginLeft: theme.spacing.sm },
        note: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
      }) as const,
    [theme],
  );

  if (rows.length === 0) return null;

  return (
    <View style={styles.root} testID="headtohead.averages">
      <Text style={styles.title}>{mh('averages.title', 'Medie a confronto')}</Text>
      {rows.map((row) => (
        <View key={row.id} style={styles.row} testID={`headtohead.average.${row.id}`}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={styles.value}>{row.value}</Text>
          {row.baseline !== null ? <Text style={styles.baseline}>{row.baseline}</Text> : null}
        </View>
      ))}
      {sampleNote !== null ? (
        <Text style={styles.note} testID="headtohead.averages.sampleNote">
          {sampleNote}
        </Text>
      ) : null}
    </View>
  );
}
```

- [ ] **Step 14: Run all component tests**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__`
Expected: PASS — every suite green.

- [ ] **Step 15: Verify the module and commit**

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: all pass.

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): presentational components"
```

---

## Task 12: Averages, the shared view shell and the two family views

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/averages.ts`
- Create: `src/modules/match/upcoming/headtohead/hooks/useHeadToHeadViewModel.ts`
- Create: `src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx`
- Create: `src/modules/match/upcoming/headtohead/views/ClassicHeadToHeadView.tsx`
- Create: `src/modules/match/upcoming/headtohead/views/StatisticsHeadToHeadView.tsx`
- Test: `src/modules/match/upcoming/headtohead/__tests__/averages.test.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/views.test.tsx`

**Interfaces:**

- Consumes: `computeConstants`, `computeSummary`, `filterByVenue`, `computeGoalTiming`, `orientMeeting`, `orientBaselineMatch`, the six components, `THRESHOLDS`, `mh`.
- Produces: `AverageMetric` and `AverageComputation` types, `computeAverages(model: HeadToHeadModel, family: ConstantFamily): AverageComputation[]`; `useHeadToHeadViewModel(model, family): HeadToHeadViewModel`; `HeadToHeadView` shell plus `HeadToHeadViewProps = { model: HeadToHeadModel; homeTeamName: string; awayTeamName: string }`; the two family views `ClassicHeadToHeadView` and `StatisticsHeadToHeadView`, both taking `HeadToHeadViewProps`.

The block order lives in `HeadToHeadView` and nowhere else. A family view only supplies its
family string, its testID, and the blocks that exist for it alone — do not re-implement the
skeleton in either one.

- [ ] **Step 1: Write the failing averages test**

Create `src/modules/match/upcoming/headtohead/__tests__/averages.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/averages.test.ts
// Descrizione: Test del calcolo delle medie a confronto.
// Responsabilita: Verificare medie sugli scontri, riferimento di baseline e gestione dei dati assenti.
// Utilizzo: Regressione sulla utility averages.

import type { BaselineMatch, H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeAverages } from '../utils/averages';

const HOME = 10;
const AWAY = 20;

const meeting = (fixtureId: number, scoreHome: number, scoreAway: number): H2HMeeting => ({
  fixtureId,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
  continuity: null,
});

const baseline = (scoreHome: number, scoreAway: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId: 900,
  date: '2026-05-01T00:00:00Z',
  teamWasHome,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
});

const model = (
  meetings: H2HMeeting[],
  homeBaseline: BaselineMatch[] = [],
  awayBaseline: BaselineMatch[] = [],
): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline,
  awayBaseline,
});

describe('computeAverages()', () => {
  it('calcola la media dei gol totali sugli scontri diretti', () => {
    const rows = computeAverages(model([meeting(1, 3, 1), meeting(2, 1, 1)]), 'classic');
    const total = rows.find((row) => row.id === 'goals_total');
    expect(total?.value).toBeCloseTo(3, 6);
  });

  it('usa la sola baseline di casa per una metrica della squadra di casa', () => {
    const rows = computeAverages(
      model([meeting(1, 3, 1)], [baseline(2, 0, true), baseline(4, 0, true)], []),
      'classic',
    );
    const goalsFor = rows.find((row) => row.id === 'goals_for');
    expect(goalsFor?.baseline).toBeCloseTo(3, 6);
  });

  it('media le due baseline per una metrica di partita', () => {
    const rows = computeAverages(
      model([meeting(1, 3, 1)], [baseline(2, 0, true)], [baseline(0, 4, false)]),
      'classic',
    );
    const total = rows.find((row) => row.id === 'goals_total');
    // casa: 2 gol totali. trasferta: 4 gol totali. media = 3.
    expect(total?.baseline).toBeCloseTo(3, 6);
  });

  it('restituisce baseline nulla quando non ci sono partite di riferimento', () => {
    const rows = computeAverages(model([meeting(1, 3, 1)]), 'classic');
    expect(rows.every((row) => row.baseline === null)).toBe(true);
  });

  it('salta le metriche senza alcun dato disponibile', () => {
    const rows = computeAverages(model([meeting(1, 3, 1)]), 'statistics');
    expect(rows).toHaveLength(0);
  });

  it('emette solo metriche della famiglia richiesta', () => {
    const rows = computeAverages(model([meeting(1, 3, 1), meeting(2, 0, 0)]), 'classic');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.family === 'classic')).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/averages.test.ts`
Expected: FAIL — `Cannot find module '../utils/averages'`

- [ ] **Step 3: Write the averages utility**

Create `src/modules/match/upcoming/headtohead/utils/averages.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/utils/averages.ts
// Descrizione: Medie degli scontri diretti confrontate con la forma recente.
// Responsabilita: Calcolare valore e riferimento per ogni metrica della famiglia scelta.
// Utilizzo: Consumata dalle views per popolare AveragesSection. Funzione pura.

import type { BaselineScope, ConstantFamily, OrientedStatline } from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';
import { orientBaselineMatch } from './baseline';
import { orientMeeting } from './orient';

export type AverageMetric = {
  id: string;
  labelKey: string;
  family: ConstantFamily;
  baselineScope: BaselineScope;
  decimals: number;
  read: (line: OrientedStatline) => number | null;
};

export type AverageComputation = {
  id: string;
  labelKey: string;
  family: ConstantFamily;
  decimals: number;
  /** Media sugli scontri diretti. */
  value: number;
  /** Media di riferimento dalla forma recente. Null se non calcolabile. */
  baseline: number | null;
};

const METRICS: AverageMetric[] = [
  {
    id: 'goals_total',
    labelKey: 'metrics.goalsTotal',
    family: 'classic',
    baselineScope: 'match',
    decimals: 2,
    read: (l) => l.goalsTotal,
  },
  {
    id: 'goals_for',
    labelKey: 'metrics.goalsFor',
    family: 'classic',
    baselineScope: 'home',
    decimals: 2,
    read: (l) => l.goalsFor,
  },
  {
    id: 'goals_against',
    labelKey: 'metrics.goalsAgainst',
    family: 'classic',
    baselineScope: 'home',
    decimals: 2,
    read: (l) => l.goalsAgainst,
  },
  {
    id: 'ht_goals_total',
    labelKey: 'metrics.htGoalsTotal',
    family: 'classic',
    baselineScope: 'match',
    decimals: 2,
    read: (l) => l.htGoalsTotal,
  },
  {
    id: 'corners_total',
    labelKey: 'metrics.cornersTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    read: (l) => l.cornersTotal,
  },
  {
    id: 'corners_for',
    labelKey: 'metrics.cornersFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    read: (l) => l.cornersFor,
  },
  {
    id: 'sot_for',
    labelKey: 'metrics.shotsOnTargetFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    read: (l) => l.shotsOnTargetFor,
  },
  {
    id: 'sot_against',
    labelKey: 'metrics.shotsOnTargetAgainst',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    read: (l) => l.shotsOnTargetAgainst,
  },
  {
    id: 'possession_for',
    labelKey: 'metrics.possessionFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 0,
    read: (l) => l.possessionFor,
  },
  {
    id: 'fouls_total',
    labelKey: 'metrics.foulsTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    read: (l) => l.foulsTotal,
  },
  {
    id: 'cards_total',
    labelKey: 'metrics.cardsTotal',
    family: 'statistics',
    baselineScope: 'match',
    decimals: 1,
    read: (l) => l.cardsTotal,
  },
  {
    id: 'big_chances_for',
    labelKey: 'metrics.bigChancesFor',
    family: 'statistics',
    baselineScope: 'home',
    decimals: 1,
    read: (l) => l.bigChancesFor,
  },
];

const meanOf = (
  lines: OrientedStatline[],
  read: (line: OrientedStatline) => number | null,
): number | null => {
  const values = lines
    .map(read)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  if (values.length === 0) return null;
  return values.reduce((acc, value) => acc + value, 0) / values.length;
};

export function computeAverages(
  model: HeadToHeadModel,
  family: ConstantFamily,
): AverageComputation[] {
  const meetings = model.meetings.map((meeting) => orientMeeting(meeting, model.orientation));
  const homeLines = model.homeBaseline.map(orientBaselineMatch);
  const awayLines = model.awayBaseline.map(orientBaselineMatch);

  const rows: AverageComputation[] = [];

  for (const metric of METRICS) {
    if (metric.family !== family) continue;

    const value = meanOf(meetings, metric.read);
    if (value === null) continue;

    const homeMean = meanOf(homeLines, metric.read);
    const awayMean = meanOf(awayLines, metric.read);

    let baseline: number | null;
    if (metric.baselineScope === 'home') baseline = homeMean;
    else if (metric.baselineScope === 'away') baseline = awayMean;
    else {
      const parts = [homeMean, awayMean].filter((part): part is number => part !== null);
      baseline =
        parts.length === 0 ? null : parts.reduce((acc, part) => acc + part, 0) / parts.length;
    }

    rows.push({
      id: metric.id,
      labelKey: metric.labelKey,
      family: metric.family,
      decimals: metric.decimals,
      value,
      baseline,
    });
  }

  return rows;
}
```

- [ ] **Step 4: Add the metric labels to both i18n bundles**

In `src/modules/match/upcoming/headtohead/i18n/it.json`, add:

```json
  "metrics": {
    "goalsTotal": "Gol totali",
    "goalsFor": "Gol {{home}}",
    "goalsAgainst": "Gol {{away}}",
    "htGoalsTotal": "Gol primo tempo",
    "cornersTotal": "Corner totali",
    "cornersFor": "Corner {{home}}",
    "shotsOnTargetFor": "Tiri in porta {{home}}",
    "shotsOnTargetAgainst": "Tiri in porta {{away}}",
    "possessionFor": "Possesso {{home}}",
    "foulsTotal": "Falli totali",
    "cardsTotal": "Cartellini totali",
    "bigChancesFor": "Grandi occasioni {{home}}"
  }
```

In `src/modules/match/upcoming/headtohead/i18n/en.json`, add:

```json
  "metrics": {
    "goalsTotal": "Total goals",
    "goalsFor": "{{home}} goals",
    "goalsAgainst": "{{away}} goals",
    "htGoalsTotal": "First-half goals",
    "cornersTotal": "Total corners",
    "cornersFor": "{{home}} corners",
    "shotsOnTargetFor": "{{home}} shots on target",
    "shotsOnTargetAgainst": "{{away}} shots on target",
    "possessionFor": "{{home}} possession",
    "foulsTotal": "Total fouls",
    "cardsTotal": "Total cards",
    "bigChancesFor": "{{home}} big chances"
  }
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/averages.test.ts`
Expected: PASS, 6 tests

- [ ] **Step 6: Write the failing views test**

Create `src/modules/match/upcoming/headtohead/__tests__/views.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
// Descrizione: Test di composizione delle due viste per famiglia di mercato.
// Responsabilita: Verificare quali blocchi compaiono e che il filtro campo restringa le sfide.
// Utilizzo: Regressione sulle views classic e statistics.

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import type { H2HMeeting, HeadToHeadModel } from '../types/domain';
import { ClassicHeadToHeadView } from '../views/ClassicHeadToHeadView';
import { StatisticsHeadToHeadView } from '../views/StatisticsHeadToHeadView';

const HOME = 10;
const AWAY = 20;

const meeting = (fixtureId: number, homeTeamId: number): H2HMeeting => ({
  fixtureId,
  date: `2025-0${fixtureId}-04T00:00:00Z`,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId,
  awayTeamId: homeTeamId === HOME ? AWAY : HOME,
  scoreHome: 2,
  scoreAway: 1,
  htHome: 1,
  htAway: 0,
  stats: null,
  goals: [{ minute: 30, teamId: HOME, penalty: false }],
  continuity: 0.8,
});

const model: HeadToHeadModel = {
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings: [meeting(1, HOME), meeting(2, AWAY), meeting(3, HOME), meeting(4, HOME)],
  homeBaseline: [],
  awayBaseline: [],
};

const props = { model, homeTeamName: 'Real', awayTeamName: 'Villarreal' };

describe('<ClassicHeadToHeadView />', () => {
  it('mostra intestazione, medie, quando si sblocca e lista sfide', () => {
    render(<ClassicHeadToHeadView {...props} />);
    expect(screen.getByTestId('headtohead.header')).toBeTruthy();
    expect(screen.getByTestId('headtohead.averages')).toBeTruthy();
    expect(screen.getByTestId('headtohead.timing')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
  });

  it('restringe le sfide quando si sceglie il filtro campo', () => {
    render(<ClassicHeadToHeadView {...props} />);
    expect(screen.getAllByTestId(/^headtohead\.meeting\.\d+$/)).toHaveLength(4);
    fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
    expect(screen.getAllByTestId(/^headtohead\.meeting\.\d+$/)).toHaveLength(3);
  });

  it('sotto le quattro sfide nasconde le costanti e avvisa sul campione', () => {
    const scarce = { ...model, meetings: model.meetings.slice(0, 2) };
    render(<ClassicHeadToHeadView {...props} model={scarce} />);
    expect(screen.queryByTestId('headtohead.constants')).toBeNull();
    expect(screen.getByTestId('headtohead.averages.sampleNote')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
  });
});

describe('<StatisticsHeadToHeadView />', () => {
  it('non mostra il blocco quando si sblocca', () => {
    render(<StatisticsHeadToHeadView {...props} />);
    expect(screen.getByTestId('headtohead.header')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
    expect(screen.queryByTestId('headtohead.timing')).toBeNull();
  });
});
```

- [ ] **Step 7: Write the view-model hook**

Both views need the same derived state: the venue filter, the four computations scoped to it, and the
meeting rows sorted newest first. That belongs in one hook, not copied twice.

Create `src/modules/match/upcoming/headtohead/hooks/useHeadToHeadViewModel.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/hooks/useHeadToHeadViewModel.ts
// Descrizione: Stato derivato condiviso dalle due viste del testa a testa.
// Responsabilita: Filtro campo, sintesi, costanti, medie e righe ordinate per la famiglia scelta.
// Utilizzo: Consumato da HeadToHeadView. Nessuna chiamata di rete.

import { useMemo, useState } from 'react';

import type { ConstantFamily, ConstantsResult } from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';
import type { AverageComputation } from '../utils/averages';
import { computeAverages } from '../utils/averages';
import { computeConstants } from '../utils/constantsEngine';
import type { OrientedMeeting } from '../utils/orient';
import { orientMeeting } from '../utils/orient';
import type { H2HSummary } from '../utils/summary';
import { computeSummary, filterByVenue } from '../utils/summary';

export type HeadToHeadViewModel = {
  /** Il modello ristretto dal filtro campo. Le altre proprieta derivano da questo. */
  scoped: HeadToHeadModel;
  summary: H2HSummary;
  constants: ConstantsResult;
  averages: AverageComputation[];
  /** Sfide orientate, dalla piu recente alla piu vecchia. */
  rows: OrientedMeeting[];
  onlyUpcomingVenue: boolean;
  setOnlyUpcomingVenue: (value: boolean) => void;
};

export function useHeadToHeadViewModel(
  model: HeadToHeadModel,
  family: ConstantFamily,
): HeadToHeadViewModel {
  const [onlyUpcomingVenue, setOnlyUpcomingVenue] = useState(false);

  const scoped = useMemo(() => filterByVenue(model, onlyUpcomingVenue), [model, onlyUpcomingVenue]);
  const summary = useMemo(() => computeSummary(scoped), [scoped]);
  const constants = useMemo(() => computeConstants(scoped, family), [scoped, family]);
  const averages = useMemo(() => computeAverages(scoped, family), [scoped, family]);
  const rows = useMemo(
    () =>
      scoped.meetings
        .map((meeting) => orientMeeting(meeting, scoped.orientation))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [scoped],
  );

  return {
    scoped,
    summary,
    constants,
    averages,
    rows,
    onlyUpcomingVenue,
    setOnlyUpcomingVenue,
  };
}
```

- [ ] **Step 8: Write the shared view shell**

The block order is identical in both families; only the family string and the classic-only blocks
differ. One parameterised shell renders the skeleton and takes the family-specific content as a slot.

Create `src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx
// Descrizione: Guscio comune del testa a testa, parametrico sulla famiglia di mercato.
// Responsabilita: Ordinare intestazione, costanti, medie, blocchi specifici e lista sfide.
// Utilizzo: Usato da ClassicHeadToHeadView e StatisticsHeadToHeadView.

import React, { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { AveragesSection } from '../components/AveragesSection';
import { ConstantsSection } from '../components/ConstantsSection';
import { H2HHeaderCard } from '../components/H2HHeaderCard';
import { MeetingRow } from '../components/MeetingRow';
import { THRESHOLDS } from '../constants/thresholds';
import { useHeadToHeadViewModel } from '../hooks/useHeadToHeadViewModel';
import { mh } from '../i18n/register';
import type { ConstantFamily } from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';

export type HeadToHeadViewProps = {
  model: HeadToHeadModel;
  homeTeamName: string;
  awayTeamName: string;
};

export type HeadToHeadShellProps = HeadToHeadViewProps & {
  family: ConstantFamily;
  testID: string;
  /** Blocchi specifici della famiglia, inseriti fra le medie e la lista sfide. */
  extras?: (viewModel: ReturnType<typeof useHeadToHeadViewModel>) => React.ReactNode;
};

export function HeadToHeadView({
  model,
  homeTeamName,
  awayTeamName,
  family,
  testID,
  extras,
}: HeadToHeadShellProps) {
  const theme = useAppTheme();
  const viewModel = useHeadToHeadViewModel(model, family);
  const { constants, summary, averages, rows } = viewModel;

  const styles = useMemo(
    () =>
      ({
        content: { padding: theme.spacing.md },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        section: { marginBottom: theme.spacing.lg },
      }) as const,
    [theme],
  );

  // Sotto la soglia minima non ci sono costanti da mostrare: la lista sale in cima
  // perche diventa l unica evidenza disponibile.
  const meetingsSection = (
    <View style={styles.section} testID="headtohead.meetings">
      <Text style={styles.title}>{mh('meetings.title', 'Le sfide')}</Text>
      {rows.map((meeting) => (
        <MeetingRow key={meeting.fixtureId} meeting={meeting} family={family} />
      ))}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.content} testID={testID}>
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={viewModel.onlyUpcomingVenue}
        onToggleVenue={viewModel.setOnlyUpcomingVenue}
        homeTeamName={homeTeamName}
        awayTeamName={awayTeamName}
      />

      {constants.suppressed ? meetingsSection : null}

      <ConstantsSection
        result={constants}
        homeTeamName={homeTeamName}
        awayTeamName={awayTeamName}
      />

      <AveragesSection
        rows={averages.map((row) => ({
          id: row.id,
          label: mh(row.labelKey, row.id, { home: homeTeamName, away: awayTeamName }),
          value: row.value.toFixed(row.decimals),
          baseline: row.baseline === null ? null : row.baseline.toFixed(row.decimals),
        }))}
        sampleNote={
          constants.suppressed
            ? mh(
                'constants.sampleTooSmall',
                'Servono almeno {{count}} sfide per cercare andamenti ricorrenti',
                { count: THRESHOLDS.minMeetings },
              )
            : null
        }
      />

      {extras ? extras(viewModel) : null}

      {constants.suppressed ? null : meetingsSection}
    </ScrollView>
  );
}
```

- [ ] **Step 9: Write the two family views**

Create `src/modules/match/upcoming/headtohead/views/ClassicHeadToHeadView.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/views/ClassicHeadToHeadView.tsx
// Descrizione: Testa a testa per i mercati classici.
// Responsabilita: Aggiungere al guscio comune i blocchi che esistono solo qui.
// Utilizzo: Selezionata da PreMatchHeadToHeadScreen quando la famiglia e 'classic'.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { GoalTimingCard } from '../components/GoalTimingCard';
import { mh } from '../i18n/register';
import { computeGoalTiming } from '../utils/goalTiming';
import type { HeadToHeadViewProps } from './HeadToHeadView';
import { HeadToHeadView } from './HeadToHeadView';

export type { HeadToHeadViewProps } from './HeadToHeadView';

export function ClassicHeadToHeadView({ model, homeTeamName, awayTeamName }: HeadToHeadViewProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        section: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        muted: { color: theme.colors.textMuted },
      }) as const,
    [theme],
  );

  return (
    <HeadToHeadView
      model={model}
      homeTeamName={homeTeamName}
      awayTeamName={awayTeamName}
      family="classic"
      testID="headtohead.view.classic"
      extras={({ scoped, summary }) => (
        <>
          <GoalTimingCard summary={computeGoalTiming(scoped)} homeTeamName={homeTeamName} />

          {summary.repeatedScorelines.length > 0 ? (
            <View style={styles.section} testID="headtohead.scorelines">
              <Text style={styles.title}>{mh('scorelines.title', 'Risultati ripetuti')}</Text>
              {summary.repeatedScorelines.map((entry) => (
                <Text key={entry.scoreline} style={styles.muted}>
                  {mh('scorelines.repeated', '{{score}} uscito {{count}} volte', {
                    score: entry.scoreline,
                    count: entry.count,
                  })}
                </Text>
              ))}
            </View>
          ) : null}
        </>
      )}
    />
  );
}
```

Create `src/modules/match/upcoming/headtohead/views/StatisticsHeadToHeadView.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/views/StatisticsHeadToHeadView.tsx
// Descrizione: Testa a testa per i mercati statistici.
// Responsabilita: Rendere il guscio comune senza blocchi aggiuntivi.
// Utilizzo: Selezionata da PreMatchHeadToHeadScreen quando la famiglia e 'statistics'.

import React from 'react';

import type { HeadToHeadViewProps } from './HeadToHeadView';
import { HeadToHeadView } from './HeadToHeadView';

export function StatisticsHeadToHeadView({
  model,
  homeTeamName,
  awayTeamName,
}: HeadToHeadViewProps) {
  return (
    <HeadToHeadView
      model={model}
      homeTeamName={homeTeamName}
      awayTeamName={awayTeamName}
      family="statistics"
      testID="headtohead.view.statistics"
    />
  );
}
```

- [ ] **Step 10: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/views.test.tsx`
Expected: PASS, 4 tests

- [ ] **Step 11: Verify the module and commit**

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: all pass.

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): averages utility and the two market-family views"
```

---

## Task 13: Screen, edge states, routes and tab registration

The screen owns the flag check, the loading and error states, and the first-meeting state. Note the
deliberate difference from Compare: **there is no first-matchday gate here.** Compare blocks on the
opening matchday because it has no seasonal statistics to predict from; head-to-head works normally
and is at its most useful precisely then.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/components/FirstMeetingState.tsx`
- Create: `src/modules/match/upcoming/headtohead/screens/PreMatchHeadToHeadScreen.tsx`
- Create: `app/match/[id]/(tabs)/headtohead.tsx`
- Create: `app/match/upcoming/[id]/headtohead/index.tsx`
- Modify: `app/match/[id]/(tabs)/_layout.tsx:99-105`
- Modify: `src/modules/match/upcoming/headtohead/index.ts`
- Test: `src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx`

**Interfaces:**

- Consumes: `useHeadToHead`, both views, `isMatchPreMatchHeadToHeadEnabled`, `AppEmptyState`, `MarketFamily`.
- Produces: `PreMatchHeadToHeadScreen` with `PreMatchHeadToHeadScreenProps = { homeTeamId: string; awayTeamId: string; homeTeam: { name: string; logo: string }; awayTeam: { name: string; logo: string }; marketFamily?: MarketFamily }`.

- [ ] **Step 1: Write the failing screen test**

Create `src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx
// Descrizione: Test dello screen del testa a testa.
// Responsabilita: Verificare flag, stati di caricamento ed errore, prima sfida e scelta della vista.
// Utilizzo: Regressione principale sugli stati limite del modulo.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

jest.mock('@/core/flags', () => ({
  isMatchPreMatchHeadToHeadEnabled: jest.fn(() => true),
}));
jest.mock('../hooks/useHeadToHead', () => ({
  useHeadToHead: jest.fn(),
}));

import { isMatchPreMatchHeadToHeadEnabled } from '@/core/flags';

import { useHeadToHead } from '../hooks/useHeadToHead';
import { PreMatchHeadToHeadScreen } from '../screens/PreMatchHeadToHeadScreen';

const flagMock = isMatchPreMatchHeadToHeadEnabled as jest.Mock;
const hookMock = useHeadToHead as jest.Mock;

const props = {
  homeTeamId: '10',
  awayTeamId: '20',
  homeTeam: { name: 'Real', logo: '' },
  awayTeam: { name: 'Villarreal', logo: '' },
};

const modelWith = (meetingCount: number) => ({
  orientation: { homeTeamId: 10, awayTeamId: 20 },
  meetings: Array.from({ length: meetingCount }, (_, index) => ({
    fixtureId: index + 1,
    date: '2025-10-04T00:00:00Z',
    leagueId: 564,
    leagueName: 'La Liga',
    seasonName: '2025/2026',
    homeTeamId: 10,
    awayTeamId: 20,
    scoreHome: 2,
    scoreAway: 1,
    htHome: 1,
    htAway: 0,
    stats: null,
    goals: null,
    continuity: null,
  })),
  homeBaseline: [],
  awayBaseline: [],
});

beforeEach(() => {
  jest.clearAllMocks();
  flagMock.mockReturnValue(true);
  hookMock.mockReturnValue({
    model: modelWith(4),
    isLoading: false,
    isError: false,
    error: null,
  });
});

describe('<PreMatchHeadToHeadScreen />', () => {
  it('mostra lo stato disabilitato quando il flag e spento', () => {
    flagMock.mockReturnValue(false);
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.disabled')).toBeTruthy();
  });

  it('mostra il caricamento', () => {
    hookMock.mockReturnValue({ model: null, isLoading: true, isError: false, error: null });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.loading')).toBeTruthy();
  });

  it('mostra l errore', () => {
    hookMock.mockReturnValue({
      model: null,
      isLoading: false,
      isError: true,
      error: new Error('boom'),
    });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.error')).toBeTruthy();
  });

  it('mostra lo stato prima sfida senza precedenti', () => {
    hookMock.mockReturnValue({
      model: modelWith(0),
      isLoading: false,
      isError: false,
      error: null,
    });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.firstMeeting')).toBeTruthy();
  });

  it('sceglie la vista classica', () => {
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('headtohead.view.classic')).toBeTruthy();
  });

  it('sceglie la vista statistica', () => {
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="statistics" />);
    expect(screen.getByTestId('headtohead.view.statistics')).toBeTruthy();
  });

  it('ripiega su statistics quando la famiglia non e specificata', () => {
    render(<PreMatchHeadToHeadScreen {...props} />);
    expect(screen.getByTestId('headtohead.view.statistics')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx`
Expected: FAIL — `Cannot find module '../screens/PreMatchHeadToHeadScreen'`

- [ ] **Step 3: Write FirstMeetingState**

Create `src/modules/match/upcoming/headtohead/components/FirstMeetingState.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/components/FirstMeetingState.tsx
// Descrizione: Stato mostrato quando le due squadre non si sono mai affrontate.
// Responsabilita: Spiegare l assenza di precedenti e mostrare come arrivano le due squadre.
// Utilizzo: Renderizzato da PreMatchHeadToHeadScreen quando non ci sono sfide.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { HeadToHeadModel } from '../types/domain';
import { orientBaselineMatch } from '../utils/baseline';

export type FirstMeetingStateProps = {
  model: HeadToHeadModel;
  homeTeamName: string;
  awayTeamName: string;
};

const averageGoals = (values: number[]): string =>
  values.length === 0
    ? '—'
    : (values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2);

export function FirstMeetingState({ model, homeTeamName, awayTeamName }: FirstMeetingStateProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { padding: theme.spacing.xl },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        subtitle: { color: theme.colors.textSecondary, marginBottom: theme.spacing.lg },
        row: {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingVertical: theme.spacing.sm,
        },
        label: { color: theme.colors.textSecondary },
        value: { color: theme.colors.textPrimary },
      }) as const,
    [theme],
  );

  const homeGoals = model.homeBaseline.map((match) => orientBaselineMatch(match).goalsFor);
  const awayGoals = model.awayBaseline.map((match) => orientBaselineMatch(match).goalsFor);

  return (
    <View style={styles.root} testID="screen.match.headtohead.firstMeeting">
      <Text style={styles.title}>
        {mh('empty.firstMeeting.title', 'Prima sfida tra queste squadre')}
      </Text>
      <Text style={styles.subtitle}>
        {mh(
          'empty.firstMeeting.subtitle',
          'Non ci sono precedenti in archivio. Qui sotto trovi come arrivano le due squadre.',
        )}
      </Text>

      <View style={styles.row}>
        <Text style={styles.label}>{homeTeamName}</Text>
        <Text style={styles.value}>{averageGoals(homeGoals)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{awayTeamName}</Text>
        <Text style={styles.value}>{averageGoals(awayGoals)}</Text>
      </View>
    </View>
  );
}
```

- [ ] **Step 4: Write the screen**

Create `src/modules/match/upcoming/headtohead/screens/PreMatchHeadToHeadScreen.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/screens/PreMatchHeadToHeadScreen.tsx
// Descrizione: Orchestratore della schermata Testa a testa pre-match.
// Responsabilita: Flag, stati di caricamento ed errore, prima sfida e scelta della vista per famiglia.
// Utilizzo: Invocata dalle route sottili tab e standalone.

import React, { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { isMatchPreMatchHeadToHeadEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import type { MarketFamily } from '@/shared/markets/types';
import { AppEmptyState } from '@/shared/ui/states';

import { FirstMeetingState } from '../components/FirstMeetingState';
import { useHeadToHead } from '../hooks/useHeadToHead';
import { mh, registerMatchHeadToHeadI18n } from '../i18n/register';
import { ClassicHeadToHeadView } from '../views/ClassicHeadToHeadView';
import { StatisticsHeadToHeadView } from '../views/StatisticsHeadToHeadView';

export type PreMatchHeadToHeadScreenProps = {
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
  marketFamily?: MarketFamily;
};

export function PreMatchHeadToHeadScreen(props: PreMatchHeadToHeadScreenProps) {
  registerMatchHeadToHeadI18n();
  const theme = useAppTheme();
  const enabled = isMatchPreMatchHeadToHeadEnabled();

  const styles = useMemo(
    () =>
      ({
        centered: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        screen: { flex: 1 },
        message: { color: theme.colors.textPrimary, marginTop: theme.spacing.sm },
      }) as const,
    [theme],
  );

  const { model, isLoading, isError } = useHeadToHead({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    enabled,
  });

  if (!enabled) {
    return (
      <View style={styles.centered} testID="screen.match.headtohead.disabled">
        <AppEmptyState
          title={mh('disabled', 'Testa a testa temporaneamente disabilitato')}
          testID="match.headtohead.disabled.empty"
        />
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered} testID="screen.match.headtohead.loading">
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Text style={styles.message}>{mh('loading', 'Caricamento scontri diretti...')}</Text>
      </View>
    );
  }

  if (isError || !model) {
    return (
      <View style={styles.centered} testID="screen.match.headtohead.error">
        <AppEmptyState
          title={mh(
            'error.generic',
            'Si è verificato un errore durante il caricamento degli scontri diretti',
          )}
          testID="match.headtohead.error.empty"
        />
      </View>
    );
  }

  if (model.meetings.length === 0) {
    return (
      <FirstMeetingState
        model={model}
        homeTeamName={props.homeTeam.name}
        awayTeamName={props.awayTeam.name}
      />
    );
  }

  const viewProps = {
    model,
    homeTeamName: props.homeTeam.name,
    awayTeamName: props.awayTeam.name,
  };

  return (
    <View style={styles.screen} testID="screen.match.headtohead">
      {props.marketFamily === 'classic' ? (
        <ClassicHeadToHeadView {...viewProps} />
      ) : (
        <StatisticsHeadToHeadView {...viewProps} />
      )}
    </View>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx`
Expected: PASS, 7 tests

- [ ] **Step 6: Complete the barrel**

Replace the contents of `src/modules/match/upcoming/headtohead/index.ts` with:

```ts
// File: src/modules/match/upcoming/headtohead/index.ts
// Descrizione: Barrel del modulo Testa a testa pre-match.
// Responsabilita: Esporre la public API verso app/ e altri moduli.
// Utilizzo: Importare da '@/modules/match/upcoming/headtohead'.
export { PreMatchHeadToHeadScreen } from './screens/PreMatchHeadToHeadScreen';
export type { PreMatchHeadToHeadScreenProps } from './screens/PreMatchHeadToHeadScreen';
export { useHeadToHead } from './hooks/useHeadToHead';
export type { UseHeadToHeadParams, UseHeadToHeadResult } from './hooks/useHeadToHead';
export { THRESHOLDS } from './constants/thresholds';
export { computeConstants } from './utils/constantsEngine';
export { computeGoalTiming } from './utils/goalTiming';
export { computeSummary, filterByVenue } from './utils/summary';
export { computeAverages } from './utils/averages';
export type { ConstantFamily, ConstantsResult, EvaluatedCandidate } from './types/constants';
export type {
  BaselineMatch,
  H2HGoal,
  H2HMeeting,
  H2HMeetingStats,
  H2HOrientation,
  HeadToHeadModel,
} from './types/domain';
export type { GoalTimingBand, GoalTimingSummary } from './utils/goalTiming';
export type { H2HBalance, H2HSummary, RepeatedScoreline, ResultDot, Streak } from './utils/summary';
export {
  headToHeadBaselineKey,
  headToHeadContinuityKey,
  headToHeadGoalsKey,
  headToHeadMeetingsKey,
} from './services/queryKeys';
```

- [ ] **Step 7: Create the tab route**

Create `app/match/[id]/(tabs)/headtohead.tsx`:

```tsx
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { isMatchPreMatchMarketPickerEnabled } from '@/core/flags';
import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { PreMatchHeadToHeadScreen } from '@/modules/match/upcoming/headtohead';

export default function HeadToHeadTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();
  const marketFamily = pickerEnabled ? (match?.prematchMarketFamily ?? null) : 'statistics';
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
        message: { color: theme.colors.textPrimary },
      }) as const,
    [theme],
  );

  return (
    <MatchTabFrame>
      {matchData && marketFamily ? (
        <PreMatchHeadToHeadScreen
          homeTeamId={String(matchData.home_team_id)}
          awayTeamId={String(matchData.away_team_id)}
          marketFamily={marketFamily}
          homeTeam={{
            name: matchData.home_team?.name ?? '',
            logo: matchData.home_team?.logo ?? '',
          }}
          awayTeam={{
            name: matchData.away_team?.name ?? '',
            logo: matchData.away_team?.logo ?? '',
          }}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>
            {matchData
              ? t(
                  'match.prematch.marketPicker.waitingSelection',
                  'Seleziona il tipo di mercati per continuare',
                )
              : t('match.prematch.marketPicker.matchUnavailable', 'Partita non disponibile')}
          </Text>
        </View>
      )}
    </MatchTabFrame>
  );
}
```

- [ ] **Step 8: Create the standalone route**

Create `app/match/upcoming/[id]/headtohead/index.tsx`:

```tsx
// Thin route per il testa a testa pre-partita.
// Responsabilità: leggere parametri (da route o da props) e delegare alla Screen del modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { PreMatchHeadToHeadScreen } from '@/modules/match/upcoming/headtohead';
import type { PreMatchHeadToHeadScreenProps } from '@/modules/match/upcoming/headtohead';
import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';

type RouteProps = Partial<PreMatchHeadToHeadScreenProps>;

const getParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) return value[0];
  return value;
};

export default function HeadToHeadRoute(props?: RouteProps) {
  const { id, homeTeamId, awayTeamId, homeTeamName, awayTeamName, homeTeamLogo, awayTeamLogo } =
    useLocalSearchParams();

  const matchId = getParam(id);
  const resolvedHomeTeamId = props?.homeTeamId ?? getParam(homeTeamId);
  const resolvedAwayTeamId = props?.awayTeamId ?? getParam(awayTeamId);

  if (!resolvedHomeTeamId || !resolvedAwayTeamId) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Testa a testa non disponibile"
        sectionLabel="il testa a testa"
      />
    );
  }

  return (
    <PreMatchHeadToHeadScreen
      homeTeamId={String(resolvedHomeTeamId)}
      awayTeamId={String(resolvedAwayTeamId)}
      homeTeam={{
        name: props?.homeTeam?.name ?? getParam(homeTeamName) ?? '',
        logo: props?.homeTeam?.logo ?? getParam(homeTeamLogo) ?? '',
      }}
      awayTeam={{
        name: props?.awayTeam?.name ?? getParam(awayTeamName) ?? '',
        logo: props?.awayTeam?.logo ?? getParam(awayTeamLogo) ?? '',
      }}
      marketFamily={props?.marketFamily}
    />
  );
}
```

- [ ] **Step 9: Register the tab**

In `app/match/[id]/(tabs)/_layout.tsx`, inside the non-finished branch, insert a new screen between
the `analysis` and `officials` entries (currently lines 88 to 98):

```tsx
<TopTabs.Screen
  name="headtohead"
  options={{
    tabBarTestID: 'tab.match.headToHead',
    title: t('match.tabs.headToHead', 'Testa a testa'),
  }}
/>
```

- [ ] **Step 10: Run the full module verification**

Run: `npm run module:verify -- match-upcoming-headtohead`
Expected: lint, typecheck and every test suite pass.

- [ ] **Step 11: Run the repository-wide gates**

Run: `npm run verify`
Expected: lint, typecheck and the full Jest run pass. Fix anything the new route registration broke
in `app/match/[id]/__tests__` or `app/match/upcoming/[id]/__tests__/standalone.route.test.tsx`
before continuing.

- [ ] **Step 12: Commit**

```bash
git add src/modules/match/upcoming/headtohead app/match
git commit -m "feat(headtohead): screen, edge states, routes and tab registration"
```

---

## Done criteria

The feature is complete when all of the following hold:

- `npm run verify` passes from a clean tree.
- `npm run module:verify -- match-upcoming-headtohead` passes.
- Opening an upcoming match and choosing either market family shows a `Testa a testa` tab whose
  content changes with the choice.
- A fixture with no prior meetings shows the first-meeting state rather than an empty page.
- A fixture with fewer than four prior meetings shows no constants section.
- The constants section always shows its denominator, and never shows more than four entries.
- The feature flag `match_prematch_head_to_head` gates the whole tab.

## Deferred, deliberately

Recurring goalscorers, referee history, coaching changes, expected-goals comparison, historical odds.
The design spec records why each was dropped. Do not add them without changing the spec first.
