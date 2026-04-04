# BUNDLE-16 Leagues Statistics Current Team Filter

## Findings

- user-reported transferred players still visible in league leaderboards for their former team
- user-requested team logo before the team name in player rows

## Goal

Make `leagues-statistics` show only rows that still belong to the player current team, and restore the team logo in the player row metadata.

## Allowed files

- `src/modules/leagues/statistics/**/*`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- leagues modules outside `statistics`
- player/team profile modules outside the shared row presentation already used here
- Supabase migrations or provider normalization jobs
- unrelated UI/theme refactors

## Expected outcomes

1. A player row is discarded when `player_general_stats.team_id` does not match the current `players.team_id`.
2. Missing provider values for the current team do not over-filter valid rows.
3. Former-team rows no longer survive the top ranking even if they still meet the minimum-appearances threshold.
4. Player rows show the team logo before the team name.
5. Targeted regressions cover both the stale-team filter and the restored row presentation.

## Non-goals

- rebuilding transfer history logic from `player_transfers`
- changing statistics ordering or formatting rules outside the current-team filter
- touching leagues screens outside `statistics`

## Validation

- verify former-team rows are filtered out when `players.team_id` differs from the stats row team
- verify current-team rows remain visible
- verify the player row still renders player name, team name, and value with the team logo visible
- run the smallest targeted lint/tests possible on touched files
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when transferred or sold players no longer appear in the leaderboard for a former team and the player row metadata remains visually complete.
