# BUNDLE-15 Leagues Statistics Minimum Sample

## Findings

- user-reported per-match league rankings inflated by players with too few appearances for the displayed team
- user-reported early-season empty state missing the reason for unavailable per-match rankings
- user-reported duplicate-key warning after tapping `Mostra Altro`

## Goal

Make the `leagues-statistics` rankings use a meaningful team sample for per-match categories, while keeping `Gol` and `Assist` visible without the minimum-appearances gate.

## Allowed files

- `src/modules/leagues/statistics/**/*`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- leagues modules outside `statistics`
- homepage/account/auth modules
- match/player/team/referee modules
- Supabase migrations or provider schema changes
- unrelated analytics or navigation refactors

## Expected outcomes

1. Per-match categories require at least `5` appearances with the displayed team before a player can appear in the leaderboard.
2. `total_goals` and `total_assists` remain visible without the minimum-appearances filter.
3. When per-match leaderboards are empty only because nobody reached the minimum sample yet, the UI explains that condition instead of showing a generic empty state.
4. Category-level empty states can explain the minimum-sample rule for the affected stat only.
5. `Mostra Altro` and modal rendering no longer warn about duplicate React keys when provider rows reuse the same player id.
6. Targeted tests cover the restored query, hook, screen, and list rendering behavior.

## Non-goals

- redesigning the statistics screen layout
- changing category order or formatting rules
- touching leagues data outside `statistics`
- introducing app-wide ranking heuristics outside this module

## Validation

- verify the minimum-appearances gate applies only to per-match categories
- verify the empty-state explanation appears when rankings are blocked early in the season
- verify duplicate-key warnings are gone in category expansion and modal rendering
- run the smallest targeted lint/tests possible on touched files
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when `leagues-statistics` no longer promotes one-match samples in per-match categories and the early-season empty states explain the minimum-sample rule clearly.
