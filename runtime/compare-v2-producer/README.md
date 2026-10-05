# Compare V2 normal producer

This tracked package executes one finite, sequential normal-production batch.
It imports the unchanged certified scorer closure from `runtime/compare-v2-shadow`
but owns a separate database principal, DSN, claim contract, entrypoint and
GitHub Actions workflow. It never reads or mutates bounded-shadow control state.

The only accepted database credential is `COMPARE_V2_PRODUCER_DSN`. One process
uses one connection, calculates its authoritative cutoff once in PostgreSQL,
processes at most the release-pinned finite batch cap, and exits. Scheduling is
external and is intentionally absent from the inert release workflow.
