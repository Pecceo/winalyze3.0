# Compare V2 exact cross-release recovery

This package is a separate, one-shot control surface for a claim that was
created by `compare_v2_producer_1_1_0` and explicitly authorized to execute one
additional attempt under `compare_v2_producer_1_1_1`.

It is not part of the recurring producer workflow. The normal scheduler still
uses `producer_claim_next`, which remains release-scoped and cannot consume a
historical `1.1.0` retryable claim.

## Provenance contract

```text
claim (origin release 1.1.0, immutable)
  -> attempt 1 -> batch 1.1.0 -> RETRYABLE_FAILED
  -> one control-plane authorization (immutable after consumption)
  -> attempt 2 -> batch 1.1.1 -> execution release 1.1.1
       -> emission -> lineage (execution artifact identity from 1.1.1)
```

The claim release describes who created the prospective work item. Attempt,
emission, and lineage execution provenance is derived through the immutable
`claim_attempt -> batch -> producer_release` relation. Historical claim and
attempt rows are never rewritten.

## Safety boundary

- The control plane alone may call
  `compare_v2.authorize_producer_cross_release_retry(uuid,text,text)`.
- The producer runtime may only consume an existing exact authorization through
  `compare_v2.producer_claim_authorized_cross_release_retry(uuid,uuid)`.
- The authorization is unique for the lifetime of the claim and is consumed in
  the same transaction that creates attempt 2.
- Repository, release pair, manifest, claim UUID, retry classification,
  prospective cutoff, and attempt cap are all fail-closed.
- `anon`, `authenticated`, and `service_role` receive no table or function
  access.

## Entrypoint

```text
recover_claim.py --claim-id <canonical-lowercase-uuid>
```

The entrypoint verifies both the unchanged `1.1.1` producer package and the
separate recovery-control manifest, then runs one exact claim with no loop over
other claims. Deployment and invocation require separate production authority.

## Disposable certification

Set `COMPARE_V2_RECOVERY_CERT_DSN` to a database whose name begins with
`compare_v2_retry_cert_`, apply the candidate migrations, and run:

```text
python runtime/compare-v2-producer-recovery/certification/certify_cross_release_retry.py
```

The certification intentionally commits synthetic data to permit a real
two-session concurrency test. Use only a disposable database and remove it
after the evidence is captured.
