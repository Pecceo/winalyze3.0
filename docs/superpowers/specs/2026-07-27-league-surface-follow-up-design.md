# League Surface Follow-up Design

## Objective

Apply the approved follow-up refinements to Research, Quotes, Standings, league Statistics,
Referee, and the favorite-league carousel. The same bundle also fixes the Research season-stats
modal scrolling defect and the `get_player_rank_facts` statement timeout exposed from that modal.

The implementation must preserve season-wide player statistics across transfers while making the
team history and match context explicit.

## Verified Current-State Findings

### Research transfer mismatch

The current `search_research_players` read model produces one candidate row per
`player_general_stats` team row, but calculates the no-event streak from all of the player's
appearances in the selected league and season. The client then deduplicates those rows by choosing
the highest `category_avg`.

The live Serie A 2025/26 data for Giovane demonstrates the mismatch:

- Hellas Verona: 21 appearances and `1.19` shots on target per match;
- Napoli: 12 appearances and `0.17` shots on target per match;
- combined season: 33 appearances and 27 shots on target, or approximately `0.82` per match;
- the player's current team is Napoli;
- the no-goal sequence spans both clubs and remains 19 appearances.

The current client therefore selects the Hellas row because `1.19` is the larger team-scoped
average, even though the no-goal sequence is season-scoped and the current team is Napoli.

### Research Stats modal scrolling

`ResearchSeasonStatsModal` already contains a `ScrollView`, but that scroll view is nested inside
the full-screen backdrop `Pressable` and another card `Pressable`. The responder hierarchy can
capture vertical gestures after a statistics section expands, especially on Android. This is the
modal opened by the Research `Stats` CTA; the standalone player Statistics tab is not the
reported surface.

### Player highlight timeout

`get_player_rank_facts` currently:

1. reads every row for all seasons of a league;
2. converts each full, very wide statistics row to JSON;
3. expands the row once for every configured metric;
4. performs partitioned window sorts;
5. filters to the requested player only at the end.

On the live Supabase project, the Giovane/Serie A 2025/26 call takes approximately 25.9 seconds,
returns six rows, and spills more than 1,400 temporary blocks to disk. A read-only equivalent using
the same 29 metrics, exact season scope, and typed lateral column values completes in approximately
80 milliseconds with no temporary-file spill. Increasing the statement timeout is therefore not
an acceptable fix.

## Research Data Semantics

### Season-wide aggregation

All candidate eligibility and drought calculations use one player-wide scope:

`player_id + league_id + season_id`

Changing clubs inside that scope never resets:

- matches played;
- matches and minutes since the selected event;
- the last event fixture;
- category volume averages.

`minMatches` uses the sum of appearances across all team rows for the selected season.

The category average uses season totals divided by summed appearances, not the maximum
team-scoped average:

- `inceppato` and `impreciso`: total shots on target / appearances;
- `spento`: total shots / appearances;
- `graziato`: total fouls / appearances;
- `morbido`: total tackles / appearances.

When a total field is unavailable, the read model falls back to a matches-weighted team average.
This keeps legacy rows usable without allowing one club spell to dominate the season.

For the verified Giovane example, a minimum average of 1 shot on target excludes the player
because the combined season average is approximately 0.82. Lowering that threshold may include
him, and the result will still show the correct 19-match season-wide drought.

### Team history and current team

The read model returns an ordered, deduplicated team history for the selected season. Historical
team membership comes primarily from `player_stats_match.player_team_id`, with lineup and
team-scoped general-stat facts as fallbacks.

The current team is resolved in this order:

1. `players.team_id` when it belongs to the selected season/league history;
2. the team attached to the latest played fixture;
3. the latest valid team-scoped general-stat row.

The immediately preceding distinct team is returned separately for the compact UI. The complete
team history remains in the domain model so a season with more than one transfer is not
misrepresented internally.

The existing `team_*` RPC fields continue to represent the current team. New history fields carry
the previous team and the team represented by the player in the last-event fixture. This avoids
using the current team to infer the opponent of a historical match.

### Match semantics

The no-event streak continues to use every qualifying played fixture in the season, ordered by
fixture date and identifier.

- The last-event match retains the historical player team for that fixture.
- The next match belongs to the current team.
- Opponent resolution uses the match-specific player team, never a single global team identifier.

## Research Result Card

The header keeps the player avatar, name, and pressure indicator. Club information moves to a
dedicated block below the header so it never competes horizontally with the pressure badge.

For a transferred player, the block renders two readable rows:

- `Attuale` + current club logo and full club name;
- `Precedente` + previous club logo and full club name.

For a player with one club, only the current row appears. Club names may occupy the full remaining
card width and use a second line only when required; they are not compressed into a pressure-chip
row.

The category-average chip has a transparent background. Its icon, text, spacing, and semantic
color remain.

The last-event and next-match rows receive full-width layout. Each available row shows:

- opponent logo;
- opponent name;
- localized fixture date;
- navigation affordance when actionable.

The historical row label names the selected event (`Ultimo gol`, `Ultimo cartellino`, and so on)
instead of the ambiguous `Ultima`, making it clear that this is the fixture containing the last
event rather than simply the player's latest appearance.

The `Stats` CTA moves outside the match text row so it cannot clip the opponent or date. Missing
match data renders an em dash without creating a misleading tap target.

## Quotes Terminal Season State

When `seasonEnded` is true, `QuotesScreen` renders one terminal state only:

- title: localized `Stagione conclusa`;
- explanatory subtitle that no further matches can exist.

The screen does not render:

- `Seleziona partita`;
- category or market cards;
- odds results;
- `Tocca qui per azzerare tutte le selezioni`;
- retry actions.

Match, market, and odds queries are disabled for this terminal state. Persisted selections may
remain stored for historical continuity but are not displayed.

## Standings

### Transparent selectors

All four table-view selector pills have transparent backgrounds in active, inactive, and disabled
states. Selection remains clear through accent border, accent text, accessibility selected state,
and reduced opacity for disabled items.

### Forma replaces Gol

The `goals` view and its `Gol/P`, `Ov 2.5`, and `BTTS` columns are removed from the selector and
table contract. The replacement `form` view uses the existing standings `form` string.

Each row exposes:

- the five most recent available results as compact `V`, `N`, and `P` semantic indicators;
- `Pt5`, calculated as `3 * wins + draws` over those results;
- the team's official standing position for context.

Opening the Forma view defaults to `Pt5` descending, then official standing position ascending.
The `Pt5` header remains sortable in both directions. Missing or partial form strings are
supported, and no synthetic match result is invented.

The semantic result indicators do not use opaque card fills. Color and outline distinguish wins,
draws, and losses while preserving the requested transparent visual language.

## League Statistics Podium

The podium circle sizes and medal borders remain unchanged. Team/player logos are reduced from the
current approximately 84% of the outer circle to approximately 72%:

- first place: about 46 px inside a 64 px circle;
- second and third: about 37 px inside a 52 px circle.

`contentFit="contain"` remains, ensuring tall or wide crests keep an even visual inset.

## Referee Minimum-Matches Filter

The filter minimum remains 1. Its maximum is derived from
`max(sortedReferees.matchesCount)` for the current league and season, with a safe minimum of 1.

The selected threshold remains inclusive:

`referee.matchesCount >= minimumMatches`

If the league's maximum changes after loading, refresh, or season change, the selected value is
clamped to the new maximum. A threshold equal to the maximum therefore displays every referee tied
for the largest number of matches, including the maximum referee itself.

The league-average band remains calculated from the full referee population.

## Favorite-League Carousel

The logo grows from 42% to 56% of the square card size. It remains directly rendered without a
white plate, uses `contentFit="contain"`, and preserves the existing card gradient, title, and tap
target.

## Research Season Stats Modal

The modal responder hierarchy changes to:

1. a non-pressable full-screen container;
2. a dedicated absolute backdrop press target used only to close the modal;
3. a non-pressable card container;
4. the vertical statistics `ScrollView`.

The blur layer does not receive pointer events. The scroll view enables nested Android scrolling
and retains a bounded height derived from the modal card. Expanding Passing or any other category
must allow the user to reach every statistic and the bottom of the section.

Backdrop tap and close-button behavior remain unchanged. Dragging inside the statistics content
must never dismiss the modal.

## Player Highlight RPC Performance

A new migration replaces the internal implementation of `get_player_rank_facts` without changing
its public parameters or return contract.

The optimized function:

- selects the whitelisted source table exactly as today;
- applies `league_id` and the supplied `season_id` before metric expansion;
- accesses whitelisted typed columns directly;
- expands only the configured typed metric values;
- retains current higher/lower ranking directions, deterministic tie-breakers, goalkeeper
  handling, top limit, ranks, and sample sizes;
- avoids whole-row `to_jsonb` conversion and all-season fallback when an exact season is selected.

If a selected season has no value for a metric, that metric has no highlight. It must not silently
compare the player with other seasons.

The migration preserves execute grants for `anon`, `authenticated`, and `service_role`.

Performance verification uses representative general, home, away, per-90, and goalkeeper calls.
The target for the verified Serie A case is comfortably below the API statement timeout, with no
temporary-file spill; the measured typed-column prototype of roughly 80 ms is the reference.

Highlight failure remains non-blocking for the statistics table. A timeout or RPC error may remove
Top-20 decoration, but it must not replace or hide the underlying player statistics.

## Testing and Verification

Implementation follows red-green-refactor with focused regression tests before production changes.

Coverage includes:

- Research aggregation across Hellas Verona and Napoli;
- combined average filtering, including the verified 0.82-vs-1 threshold case;
- season-wide drought continuity across the transfer;
- current and previous team mapping and readable rendering;
- match-specific opponent and localized date rendering;
- transparent category-average chip;
- Quotes ended-season terminal-only rendering and disabled fetching;
- transparent Standings selectors;
- Forma result parsing, `Pt5`, default ordering, sorting, missing data, and UI;
- smaller podium logo dimensions;
- dynamic Referee maximum, inclusive filtering, ties, and clamping after scope changes;
- enlarged favorite-league logo dimensions;
- Research Stats modal gesture-safe hierarchy and scroll props;
- highlight RPC contract and migration assertions.

Database verification compares the old and new RPC output for representative players wherever the
old call completes, validates the exact-season behavior, and records `EXPLAIN (ANALYZE, BUFFERS)`
for the former timeout case.

After focused tests, run:

- affected module Jest suites;
- migration/static SQL contract checks;
- TypeScript checking;
- ESLint;
- the full Jest suite;
- a scoped diff audit against every requirement in this specification.

Runtime smoke checks cover the real Giovane Research filter, transferred-team presentation,
expanded Passing statistics scrolling, ended-season Quotes, Forma ordering, and the maximum
Referee threshold.

## Out of Scope

- Resetting a player's drought when changing clubs;
- changing the meaning of league averages;
- altering subscription, league-header, Matchday, or account work completed in the preceding
  bundle;
- increasing Supabase statement timeouts;
- adding invented match, transfer, or form data when source facts are absent.
