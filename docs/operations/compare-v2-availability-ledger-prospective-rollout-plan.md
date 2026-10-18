# Compare V2 — Availability Ledger Prospective Rollout Plan

Status: plan only. It is not authorization to deploy, run a job, or change a remote database.

## Target and migration

Target: the production Supabase project that owns the approved compare_v2
private schema. Deploy the reviewed data-foundation migration in a staging
clone first, then production through the repository migration runner.
Pre-flight checks: backup/PITR confirmation, migration checksum,
private-schema ACL/RLS verification, and explicit confirmation that no
historical source is inserted as live_system_observation.

Rollback: stop the ingestion worker, revoke its service credential, and leave
the append-only ledger intact for audit. Do not delete or rewrite observations.
Schema rollback requires a separately reviewed forward migration; it is not a
down-migration or destructive reset.

## Prospective ingestion job

Run a server-owned worker at a bounded cadence. For each provider poll:

1. Fetch fixture schedule/result raw payload.
2. Canonicalize and hash the payload.
3. Insert one immutable live_system_observation revision.
4. Let the database set first_available_at, valid_from, ingested_at and
   lifecycle receipt time.
5. Append submitted, then certified only after database validation.
6. Record failures as telemetry, never by mutating prior rows.

The job uses service_role only in its server runtime. React Native and Edge
clients have no ledger access. Archive imports use the research-only path until
a signed attestation verifier is separately built and approved.

## Monitoring and alerts

Monitor per source/league:

- poll freshness and missed schedule/result windows;
- insert, certification and invalidation counts;
- source/revision uniqueness conflicts;
- ledger timestamp monotonicity and lifecycle transition rejects;
- certified coverage by kickoff horizon and completed fixture;
- provider/API error rate and payload schema drift.

Alert on a missing live schedule before the configured prediction horizon, a
result not observed within the completion SLA, any certification rejection, or
an unexpected invalidation spike. Alerts stop ingestion or require operator
triage; they must not silently fall back to sports-time data.

## Sufficiency gate

Availability-certified history is sufficient for a proposed league only after
a prospective window independently covers the intended forecast horizon and
settlement cycle, with no material ingestion gaps, verified lifecycle/provenance
for every included fixture, and enough completed fixtures for planned temporal
folds. The numeric threshold is deliberately not preset: it must be justified
per target/model during Phase 2 validation.

Until this gate passes:

    AVAILABILITY_CERTIFIED_DATASET_STATUS=BLOCKED_BY_EVIDENCE
    MODEL_TRAINING_READINESS=BLOCKED
    SHADOW_READINESS=BLOCKED
    PRODUCTION_INFERENCE_READINESS=BLOCKED
