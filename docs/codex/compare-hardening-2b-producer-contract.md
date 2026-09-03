# Compare Hardening 2B producer contract

`public.fixture_goal_model_emissions` is the only future server source for a
fixture-level Classic Compare 1X2 goal pair. This wave does not change the
current producer or Compare reader.

The producer must call `public.emit_fixture_goal_model_emission` with:

- `fixture_id` — existing fixture with a non-null kickoff;
- `model_family` — currently exactly `classic_goal_1x2`;
- `raw_model_version` — non-empty producer model version;
- `run_key` — non-empty logical producer-run identity, supplied by the producer;
- `config_hash` — nullable only until the producer has a reliable source; never send a blank value;
- `lambda_home` and `lambda_away` — one atomic, finite, strictly positive pair;
- `generated_at` — strictly before the fixture kickoff;
- `inputs_as_of` — no later than `generated_at`.

Every new logical run must create a new call with a new `run_key`. The writer
supersedes the old canonical source atomically and preserves its immutable
payload. Never update a previously emitted lambda pair, provenance field, or
generation timestamp. There is intentionally no backfill from `prediction_ai`
or `prediction_emissions`.

The table is service-role-only. A later Compare-reader wave must use the read
RPC, after an explicit client authorization decision; it must not read the
table directly.
