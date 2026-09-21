# League Table and Performance Follow-up Design

## Objective

Complete the approved league-module follow-up:

- align filter chips in Statistics, Performance, Referee, and Research with the transparent
  Standings visual language;
- make Standings rows transparent and simplify Forma to team, last five results, and recent
  points only;
- remove the next-match chip and its unused request from Teams;
- replace Performance Sintesi with a fourth, non-redundant Costruzione category and expose
  sixteen useful comparison metrics without goals for or against.

## Shared Filter-Chip Language

Standings is the source of truth for the filter-chip presentation:

- transparent background in inactive and active states;
- neutral border when inactive and accent border when active;
- secondary text when inactive and accent text when active;
- semibold inactive font and bold active font;
- compact `max(10, xs - 1)` font size;
- selected state remains available to assistive technologies.

This contract applies to:

- Statistics teams/players toggle and category chips;
- Performance venue toggle and category chips;
- Referee view toggle and metric chips;
- Research category chips and position pills.

Spacing, horizontal scrolling, sort arrows, labels, and existing test identifiers remain local to
each module.

## Standings

Every standings row uses a transparent background. Existing zone bars, borders implied by other
styles, press behavior, and semantic form outlines remain available.

The Forma view contains exactly:

- team logo and team name;
- five recent result indicators;
- `Pt5`.

It does not show the official/general standing position in either the header or rows. The general,
home, and away views continue to show their existing rank and columns. Forma sorting remains
`formPoints` descending by default, with official standing position retained only as an internal
tie-breaker.

## Teams

The visible next-match pill is removed from `TeamsCarousel`.

Because no remaining Teams surface consumes next-fixture data, `useTeamsDirectory` also stops
starting the next-fixtures query and removes `nextFixture` from `TeamDirectoryRow`. The existing
service can remain in the repository for potential future reuse, but opening or refreshing Teams
must no longer fetch it.

Team position, points, form, carousel navigation, logos, and sort behavior remain unchanged.

## Performance Data Model

Performance continues to support `generale`, `casa`, and `trasferta`. It reads:

1. the existing `team_general_stats`, `team_home_stats`, or `team_away_stats` table for team
   identity, sample size, possession, shots, saves, interceptions, fouls, and cards;
2. the existing `team_match_flow_stats` view for the matching league, season, and venue.

The two reads start in parallel and are merged by:

`team_id + league_id + season_id`

The match-flow view already aggregates only finished fixtures and exposes weighted pass/cross
accuracy. No new database object is required.

The persisted Performance query key includes schema segment `v2`. This prevents legacy cached
rows, which do not contain the nullable match-flow fields, from hydrating against the new contract
after an application update. The existing `['leagues', 'performance', 'stats']` prefix remains
unchanged for broad invalidation.

New nullable domain fields:

- `avg_dangerous_attacks_for`;
- `avg_passes_for`;
- `pass_accuracy_for_pct`;
- `cross_accuracy_for_pct`.

Missing match-flow rows remain `null`, not zero.

## Performance Categories

`Sintesi` is replaced by `Costruzione`. The default category becomes `Attacco`.

### Attacco

- `Precisione tiri`: `avg_shots_on_target_for / avg_shots_for * 100`, higher is better;
- `In area`: `avg_shots_inside_for / avg_shots_for * 100`, higher is better;
- `Non bloccati`: `(avg_shots_for - avg_shots_blocked_for) / avg_shots_for * 100`, clamped to
  `0..100`, higher is better;
- `Att. peric.`: `avg_dangerous_attacks_for`, higher is better.

### Costruzione

- `Possesso`: `avg_possession`, higher is better;
- `Passaggi`: `avg_passes_for`, higher is better;
- `Prec. pass.`: `pass_accuracy_for_pct`, higher is better;
- `Prec. cross`: `cross_accuracy_for_pct`, higher is better.

### Difesa

- `Prec. concessa`: `avg_shots_on_target_against / avg_shots_against * 100`, lower is better;
- `In area avv.`: `avg_shots_inside_against / avg_shots_against * 100`, lower is better;
- `% parate`: `avg_saves_for / avg_shots_on_target_against * 100`, clamped to `0..100`, higher is
  better;
- `Intercetti`: `avg_interceptions_for`, higher is better.

### Disciplina

- `Falli`: `avg_fouls_for`, lower is better;
- `Gialli`: `avg_yellow_cards_for`, lower is better;
- `Rossi`: `avg_red_cards_for`, lower is better;
- `Falli subiti`: `avg_fouls_against`, higher is better.

Goals for and against do not appear in any Performance category.

## Missing Values, Ranking, and Comparison

A derived ratio with a missing or non-positive denominator returns `null`. A missing flow metric
also remains `null`.

The UI formats `null` as an em dash:

`—`

Rows with a missing value:

- are excluded from rank and heat-tier calculations for that column;
- sort after available values in both sort directions;
- do not win or lose a head-to-head comparison against another missing value;
- lose only the availability comparison when the other team has a real value.

The low-sample indicator continues to use the base team-stat `matches_played`.

## Data-Quality Decisions

A live read-only audit across 25 current competitions found 100% population for passes, pass
accuracy, crosses, accurate crosses, and dangerous attacks. These fields are therefore suitable
for the universal Performance contract.

Expected-goals fields are excluded because current competitions contain empty or zero-placeholder
data. Big chances are excluded because at least one current competition reports the field as all
zero, making cross-league interpretation unreliable.

## Testing and Verification

Implementation follows red-green-refactor.

Focused coverage includes:

- transparent background and matching font contract on every scoped filter control;
- transparent Standings rows;
- no rank header or rank values in Forma;
- next-match pill absent and next-fixture query not started;
- four Performance categories and all sixteen approved columns;
- correct ratio formulas and metric direction;
- missing values excluded from ranks, sorted last, and rendered as `—`;
- merge of base team statistics with venue/season-scoped match-flow rows;
- persisted cache versioning for the extended `TeamStats` contract;
- default Performance category changed to Attacco;
- updated six-language category and metric labels.

Final gates:

- affected Jest suites;
- TypeScript checking;
- ESLint with zero warnings;
- full Jest suite;
- `git diff --check`;
- scoped live Supabase smoke for Serie A general/home/away flow rows.

## Out of Scope

- adding xG or big-chance metrics;
- changing Statistics data or podium behavior;
- changing Standings form calculation or tie-breaking;
- removing the reusable next-fixtures service from the repository;
- changing Performance row-card or comparison-panel transparency beyond the requested filter
  controls.
