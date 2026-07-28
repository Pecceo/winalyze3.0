# Match Head-to-Head Tab Design

## Objective

Add a `Testa a testa` tab to the pre-match (upcoming) surface that shows how a given fixture has
resolved across the seasons held in the database, and which outcomes recur often enough to be worth
the user's attention. The tab must respect the classic/statistics market family already chosen in
the pre-match picker, and must never present a small-sample coincidence as a finding.

## Data Reality

These figures were measured against the production database on 2026-07-28 and constrain every
decision below.

Head-to-head sample size, measured on 400 sampled upcoming fixtures:

| Prior meetings | Share of fixtures |
| -------------- | ----------------- |
| 0              | 23%               |
| 1-3            | 17%               |
| 4-6            | 43%               |
| 7+             | 17%               |

The mean is 4.2 and the modal case is 5-6 meetings. Four seasons exist (2023/2024 through
2026/2027) but two clubs meet roughly twice per season, so the sample is structurally small.

Column coverage across played fixtures:

| Source                                           | Coverage    | Notes                                                                                     |
| ------------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------- |
| `match_statistics`                               | ~97%        | possession, corners, shots, shots on target, fouls, cards, big chances, dangerous attacks |
| `fixtures.ht_home` / `ht_away`                   | ~99%        | half-time scores                                                                          |
| `events` goal rows (`type` 14, 15, 16)           | 95.8%       | `minute` populated 100%; goal count matches final score in 99.5% of fixtures              |
| `lineups`                                        | 91.7%       | `player_id` + `team_id` per fixture                                                       |
| `fixtures.referee_id` (historical)               | 90.4%       |                                                                                           |
| `fixtures.referee_id` (upcoming, within 10 days) | 8.8%        |                                                                                           |
| `premium_odds`                                   | 38 fixtures | upcoming only; unusable for history                                                       |
| `match_statistics.expected_goals_*`              | 0%          | NULL on all 27,645 rows                                                                   |

Consequences: there is no match-level xG and no historical odds, so neither may appear anywhere in
this module. The designated referee for an upcoming fixture is unknown in over 90% of cases, so no
referee section is included.

Goal-event lookups are served by the existing partial covering index
`idx_route_header_events_fixture_type_lookup ON events (fixture_id, type, minute, id) WHERE type IN
(14, 15, 16, 20, 22, 23)`, so scoping to a handful of fixture ids is an index-only scan.

## Core Principle: Every Number Carries a Baseline

A head-to-head rate stated alone is not information. `Over 2.5 in 4 of 6 meetings` reads as a
finding but may simply be how these two teams always play. Every rate the tab displays is therefore
paired with a baseline, and the comparison is what determines whether the fact is shown at all.

The baseline is built from the home side's last 10 **home** matches and the away side's last 10
**away** matches, matching the venue roles of the upcoming fixture. Team-specific predicates take the
baseline of the team they concern. Match-level predicates such as over/under or both-teams-to-score
take the mean of the two rates.

Worked example on Real Madrid vs Villarreal (6 real meetings, baseline from each side's last 10):

| Candidate                   | Raw        | Weighted | Baseline | Delta | Outcome                        |
| --------------------------- | ---------- | -------- | -------- | ----- | ------------------------------ |
| Home team scores 2+         | 6/6 · 100% | 100%     | 80%      | +20   | admitted                       |
| Over 2.5                    | 4/6 · 67%  | 63%      | 50%      | +13   | rejected, not dominant         |
| Away team fails to score 2+ | 5/6 · 83%  | 87%      | 80%      | +7    | rejected, matches its own norm |
| Both teams score            | 4/6 · 67%  | 63%      | 70%      | -7    | rejected, below baseline       |

One constant survives. The third row is the case the baseline exists to catch: striking on its face,
unremarkable once you know Villarreal away scores twice in only 20% of its matches.

## Squad Continuity as a Weight

Continuity of squad is not a section. It is a weight that runs through the whole tab and it is what
makes the small sample defensible.

For each historical meeting, continuity `c` is the mean of the two clubs' shares of players fielded
in that match who still appear in a lineup for that same club in a fixture played within the last six
months. Measured on the same pair:

| Meeting  | Home still in squad | Away still in squad |
| -------- | ------------------- | ------------------- |
| Jan 2026 | 22/22               | 19/19               |
| Oct 2025 | 21/22               | 17/20               |
| Mar 2025 | 16/20               | 14/20               |
| Oct 2024 | 17/22               | 10/19               |
| May 2024 | 15/22               | 3/20                |
| Dec 2023 | 11/20               | 3/19                |

The May 2024 meeting was contested by an away side of which three players out of twenty remain. It
should not carry the same evidential weight as the most recent meeting, and now it does not have to.

The weight applied is `w = 0.4 + 0.6 * c`. An old meeting is attenuated, never erased: a hard cutoff
would let a single recent match dictate every conclusion.

Recency is deliberately **not** a separate factor. Continuity already encodes it — older meetings
have fewer surviving players — and applying both would double-count the same signal and inflate the
most recent meeting.

Where lineup data is missing, continuity weight is neutral at `1`. Absence of data must never
penalise a meeting.

## The Constants Engine

The engine is a pure function in `utils/`. It accepts the assembled domain model and returns an
ordered list of constants. It performs no I/O, imports nothing from React, and touches no Supabase
client. This is the module's most consequential logic and the part most likely to be broken by a
future edit, so it must be testable without network or render.

Pipeline:

1. Evaluate roughly fourteen binary predicates per market family against each meeting.
2. Compute the weighted rate `p = Σ(w · x) / Σ(w)`.
3. Compute the baseline from each team's last 10 matches, respecting home and away side.
4. Admit a candidate only when `n >= 4` available meetings, and the dominance side agrees with the
   delta's sign: `p >= 75%` with delta `>= +20` percentage points, or `p <= 25%` with delta `<= -20`
   percentage points. A pattern billed as rare cannot also be billed as more frequent than these two
   teams' norm, so a high rate only admits a positive delta and a low rate only a negative one.
5. Order by absolute delta descending, not by frequency. A 6/6 rate on something that always happens
   is not news.
6. Cap the display at four constants.
7. Label reliability: `n >= 5` and delta `>= 30` points reads as a clear signal; anything else
   admitted reads as unconfirmed.
8. Always display the denominator, in the form `2 clear patterns out of 14 checked`, so the user can
   see the tab did not cherry-pick.
9. When no candidate is admitted, state that plainly and promote the meeting list.

Repeated exact scorelines are handled outside this engine because they have no sensible baseline.
They appear at the end of the section, labelled as a curiosity, and only when the same scoreline
occurred at least twice.

## Layout

The skeleton is fixed across both market families: header, constants, averages, goal timing, meeting
list. The contents of the lower blocks change with the selected family. Placing the constants above
the evidence is deliberate — it answers the question the tab exists for at the point the eye lands
first — and the header's result timeline keeps the raw evidence visible without scrolling.

**Header** — win/draw/loss balance, a result timeline of one dot per meeting up to the eight most
recent, meeting and season counts, a toggle between all meetings and meetings at the upcoming
fixture's venue, open streaks such as `no draw since 2024`, and the squad-continuity index.

**Constants** — weighted and filtered per the engine above. Suppressed entirely below four meetings.

| Family     | Candidates                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Classic    | 1X2, over/under lines, both teams to score, team scores or keeps clean sheet, half-time outcome, multigoal bands, winning margin, repeated exact scorelines |
| Statistics | corners, cards, shots on target, possession, fouls, penalties, red cards                                                                                    |

**Averages** — family-specific metrics, each against its baseline. Classic covers total and per-team
goals, first- and second-half goals, over 2.5 and both-teams-to-score rates. Statistics covers
corners, shots, possession, fouls, cards, big chances and dangerous attacks.

**Goal timing (classic only)** — mean first-goal minute, which side opens the scoring, how often the
match was goalless at half time, and the distribution of goals across six fifteen-minute bands. The
three headline figures and the half-by-half split are the claims the tab stands behind. The six bands
are visual texture only: roughly four goals per band is noise, and a band must clear the same
admission thresholds as any other candidate before it may produce a constant.

**Meeting list** — always last in both families, as the evidence behind everything above. Classic
rows show date, competition, result and half-time score; statistics rows show date, corners, shots on
target and cards. Every row carries its squad-continuity indicator.

## Architecture

Module at `src/modules/match/upcoming/headtohead/`, mirroring the existing pre-match modules:

```
components/  constants/  hooks/  i18n/  schemas/
screens/     services/   types/  utils/  views/
__tests__/   index.ts
```

`screens/PreMatchHeadToHeadScreen.tsx` selects between `views/ClassicHeadToHeadView.tsx` and
`views/StatisticsHeadToHeadView.tsx` on `marketFamily`, exactly as `PreMatchCompareScreen` does
today. Components stay presentational; all statistical logic lives in pure functions under `utils/`.

Routes are thin: a tab at `app/match/[id]/(tabs)/headtohead.tsx` reading `marketFamily` from
`MatchContext`, and a standalone route at `app/match/upcoming/[id]/headtohead/index.tsx` using
`MatchStandaloneRouteRecoveryState`. The tab is registered in `app/match/[id]/(tabs)/_layout.tsx`
with title `t('match.tabs.headToHead', 'Testa a testa')` and `tabBarTestID: 'tab.match.headToHead'`.

Feature flag `isMatchPreMatchHeadToHeadEnabled()` on key `match_prematch_head_to_head`, added
alongside the five existing pre-match flags in `src/core/flags/index.ts`.

Query keys are namespaced `['match', 'prematch', 'headtohead', ...]` following
`compare/services/queryKeys.ts`.

i18n registers namespace `match.prematch.headtohead` with `it`/`en` bundles and a local `mh()`
helper, following `compare/i18n/register.ts`.

`scripts/module-runner.js` gains a `match-upcoming-headtohead` entry using `generatedTypecheck`, not
`keepProject` — CLAUDE.md forbids new root `tsconfig.module-*` files, and Compare only uses that form
for historical reasons.

Data access starts as five client-side TanStack Query calls: head-to-head fixtures with statistics,
both teams' baselines, goal events for the meetings, goal events for the baseline, and lineups plus
current squads. Consolidating into a Postgres RPC will be considered only if measurement demands it;
moving statistical logic into the database would put it beyond Jest's reach.

## Edge Cases

| Case                     | Frequency | Behaviour                                                                                                                                                                                           |
| ------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No prior meetings        | 23%       | Dedicated first-meeting state showing the two baselines side by side, which are computed regardless                                                                                                 |
| 1-3 meetings             | 17%       | Constants suppressed, meeting list promoted to the top, averages carry a sample-size badge                                                                                                          |
| Missing match statistics | ~3%       | Candidate evaluated only on meetings that have the datum; if `n` falls below 4 the candidate drops out                                                                                              |
| Missing goal events      | ~4%       | Goal-timing block states how many meetings it is computing over                                                                                                                                     |
| Missing lineups          | ~8%       | Continuity weight neutral at `1`                                                                                                                                                                    |
| Feature flag disabled    | —         | `AppEmptyState`, matching Compare's disabled state                                                                                                                                                  |
| First matchday of season | —         | **No gate.** Compare blocks here because it has no seasonal statistics to predict from. Head-to-head works normally and is at its most useful precisely then, when it is the only history available |

## Testing

Tests are colocated in `src/modules/match/upcoming/headtohead/__tests__/` per repository convention.

The bulk of coverage targets the pure constants engine: each of the three admission thresholds at and
around its boundary, continuity weighting including the neutral-on-missing-data path, ordering by
absolute delta rather than frequency, the four-constant cap, and the no-candidate-admitted path.

Beyond that: predicate derivation per market family, each of the seven edge cases above, and a render
test per view asserting the correct family-specific blocks appear.

## Out of Scope

Expected-goals comparison, historical odds, referee history, recurring goalscorers, and coaching
changes. The first two are unsupported by the data; the third is unavailable for the upcoming fixture
in over 90% of cases and already served by the Formazioni tab; the fourth was considered and dropped;
the fifth is answered better by squad continuity, which has wider coverage.
