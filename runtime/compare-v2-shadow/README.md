# Compare V2 bounded shadow runtime

This is the production-packaged copy of the certified bounded runtime closure.
`bounded_tick.py --run-id <uuid>` performs exactly one tick and has no loop,
scheduler, activation path, retry path, or credential fallback.

The intended execution target is GitHub Actions `ubuntu-24.04`, CPython 3.12
x64. Install only the hash-locked Linux closure:

```sh
python -m pip install --isolated --require-hashes -r requirements.lock
python verify_package.py
```

The only credential accepted at execution is
`COMPARE_V2_SHADOW_RUNTIME_DSN`, a dedicated Supabase Shared Session Pooler
DSN. The runtime cannot use any service-role, direct database, or Data API
fallback. A manually dispatched workflow may execute only an already existing
bounded run UUID; it never creates or activates one.
