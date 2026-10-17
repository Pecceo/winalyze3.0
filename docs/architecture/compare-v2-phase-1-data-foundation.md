# Compare V2 — Phase 1 Data Foundation

## Certification and provenance hardening

The ledger distinguishes three evidence paths. `live_system_observation` is
the only currently certified path: `first_available_at`, `valid_from` and the
lifecycle receipt are DB-owned and anchored after the persisted ledger epoch.
Any provider-reported availability is retained only as
`provider_first_available_at`, which is non-certifying. An
`externally_attested_archive` must declare attestation type, reference and a
server-side verifier, but is research-only until that verifier exists and is
validated. `historical_backfill_unverified` is always `research_only`.

A JSON receipt or a caller-supplied timestamp is never sufficient to certify
historical availability. Consequently, `AVAILABILITY_CERTIFIED_DATASET_STATUS`
remains `BLOCKED_BY_EVIDENCE` until prospective ledger observations accumulate.

`ingested_at` is database-owned: the insert trigger overwrites any caller
value with `clock_timestamp()`. This prevents a backfill from claiming an old
ingestion time. Source revision lifecycle is append-only:

`submitted → certified → invalidated`

An invalidation is terminal. The builder accepts a revision only if its latest
lifecycle state is `certified` as of the forecast cutoff. Lifecycle `event_at`
is source-effective, while `recorded_at` is DB-owned so later capture remains
auditable without rewriting source time.

Payload, receipt, score-policy, feature and formula hashes are canonical
SHA-256 hashes of their JSONB definitions. Immutable definitions no longer
carry a mutable status. Their separate append-only lifecycle is:

`submitted → approved → retired`

The availability-certified builder evaluates registry approval at its distinct
`definition_approved_as_of`, not at sport-time `forecast_emitted_at`. An
approved feature can therefore rebuild an earlier availability-certified
cutoff without admitting future source facts. The formula candidate remains
submitted only and does not authorise training or inference.

Each availability-certified builder row returns both `source_revision_set` (the exact schedule and
historical result revisions used) and `source_revision_set_hash`. It always
returns one row for a certified target schedule, including an empty historical
sample with the schedule in provenance. The target fixture is unconditionally
excluded from historical results, even if a conflicting target-result revision
is present. Advisory transaction locks and lifecycle uniqueness constraints
serialize transitions. Defensive revokes and default privileges keep future
objects in `compare_v2` private to `service_role`.

`compare_v2.build_goal_1x2_sports_time_snapshot(...)` is a separate,
server-only research builder. It may reconstruct historical sport-time facts,
but it has no certification lifecycle and must not feed shadow, inference or
production evaluation.

## Scope

This implementation contains only the foundation required before model training:

- append-only, bitemporal availability ledger;
- versioned `GOAL_FT_90` / `1X2_FT_90` score-semantics policy;
- availability-certified point-in-time goal feature builder;
- immutable feature and formula registries;
- denylist enforcement and semantic reconciliation contracts.

It intentionally contains no training, model artifact, calibration, shadow emission, inference endpoint, or client/UI change.

## Private data boundary

All new relations live in the unexposed `compare_v2` schema. Direct client access is revoked; RLS is enabled, and only `service_role` has schema/table/function privileges. The client must never read the ledger or build features.

## Availability ledger

`compare_v2.availability_ledger` stores immutable source revisions. Each record contains the source relation and revision identity plus:

```text
event_time, first_available_at, ingested_at, valid_from, valid_to
```

For observed events:

```text
event_time <= first_available_at <= forecast_emitted_at <= kickoff
```

For future knowledge such as a schedule revision:

```text
first_available_at <= forecast_emitted_at < event_time
```

The builder reads the latest effective revision available at the requested emission time. It never consults current team aggregates, legacy predictions, odds, calibration outputs, or denylisted objects.

## Score policy

`GOAL_FT_90` and `1X2_FT_90` mean regulation time, including stoppage time and excluding extra time and shootouts. Score rules are stored as one immutable, hashed policy bundle per semantic version. `AET`, `PEN`, `FTP`, and `FT_PEN` remain canonically final fixtures but are label-eligible only when a source revision explicitly declares `score_semantics = REGULATION_90`.

Awarded, walkover, cancelled, postponed, unknown, and semantically ambiguous results are excluded from sporting labels.

## Phase-1 feature contract

`compare_v2.build_goal_1x2_feature_snapshot(...)` returns only availability-certified historical goal counts for the target league-season and teams. It requires an approved feature-registry version, a target schedule ledger revision, and an emission before kickoff.

It excludes:

- results first available after the requested emission;
- events at or after the target kickoff;
- invalid or non-`REGULATION_90` score labels;
- all non-core optional context modules.

`compare_v2.reconcile_goal_ft_90_result(...)` makes policy exclusions explicit for every result revision. A result event cannot predate its recorded kickoff; `AET`/shootout and administrative results remain retained in the ledger but are marked as excluded from the 90-minute sporting label.

## Revisions, not mutation

Ledger, policy, source contracts, denylist, feature registry, and formula registry are append-only. A correction must be recorded as a new revision; direct updates and deletes raise an exception.

## Validation

`supabase/tests/database/compare_v2_data_foundation.test.sql` verifies the private boundary, source denylist, canonical hashing, self-attested archive rejection, certified-backfill rejection, research-only archive retention, live `first_available_at` spoofing resistance, DB-owned lifecycle time, prospective zero-history output, epoch immutability, sports-time separation, score semantics and registry lifecycle. It has 26 assertions. Database status is verified only when the migration replay and this pgTAP suite run locally.
