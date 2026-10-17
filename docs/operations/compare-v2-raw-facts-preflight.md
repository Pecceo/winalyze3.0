# Compare V2 — Raw Facts Preflight

Date: 2026-09-07. Scope: read-only only; no import, deploy, extraction, commit
or push was performed.

## Evidence collected

| Environment | Discovery | Raw fixture volume | Coverage / score semantics | Extractability |
| --- | --- | --- | --- | --- |
| Local Supabase | Running local project | 0 fixtures | No local raw facts to assess | Local DB query works; no data to extract |
| Repository-linked remote project | Confirmed active and read-only reachable | 28,974 fixtures; 22,537 FT scored | 100 league-seasons; no null kickoff/context; 0 invalid FT scores | SELECT confirmed on every allowed raw relation |

The repository-linked remote project is the confirmed candidate source. The
account can enumerate the available projects; the other active project is not
assumed to be a WinAlyze raw source and was not queried.

Raw relation sizing is compatible with a controlled local import: fixtures
about 57 MB, events about 80 MB, match_statistics about 38 MB, teams about
3 MB, and reference relations below 1 MB each. The current credential has
SELECT on all allowed raw relations.

Score-status distribution supports the research label policy: FT is 22,537
rows with valid scores; AET/FTP/FT_PEN/awarded/abandoned/postponed statuses
are separately present and remain excluded from GOAL_FT_90/1X2_FT_90. There
are 6,312 future fixtures, so historical import must filter on a fixed
cutoff and must not use them as labels.

## Required read-only remote preflight

Completed checks against the linked remote source:

1. relation access for fixtures, events, match_statistics, teams, leagues and
   seasons;
2. volume, kickoff range, league-season coverage and completed-status
   distribution;
3. valid FT score coverage, missing context/kickoff and terminal-status
   exclusions;
4. source table sizing and read-only extractability.

Still required immediately before any import: duplicate-fixture audit, exact
export query checksum/count, a fixed historical cutoff, and confirmation that
the destination is an isolated local database.

No raw source is approved for import until these checks complete successfully.

## Separate operations requiring separate authorization

### 1. Historical research-only import into isolated local environment

Authority required: explicit authorization after remote preflight identifies a
source and extraction path. Operation: export only approved raw facts, load
them into an isolated local database, and materialize the Phase 1.5
research_goal dataset. It remains research-only and cannot seed shadow,
inference or production.

### 2. Controlled prospective ledger deployment

Authority required: a separate explicit authorization after the deployment plan
review. Operation: deploy the approved ledger migration through staging and
production gates, then activate the server-owned ingestion job. It does not
import historical data and does not authorize training, shadow or inference.
