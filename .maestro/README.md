# Maestro performance harness

This directory contains optional Maestro flows used to pilot Android screens
while the performance runners collect app-specific telemetry. These flows are
not functional release gates and do not depend on a dedicated Supabase project.

## Scope

- Performance flows live under `.maestro/performance/`.
- Functional release validation is a manual smoke pass on the exact TestFlight
  and Google Play internal builds selected for release.
- Keep credentials, project URLs, tokens, and mutable record identifiers outside
  tracked files.
- The production Android app id is `com.winalyze.app`.

## Performance flows

The runner `scripts/android-perf-maestro-runner.cjs` starts Maestro, collects
Android logcat output, and writes the Markdown or JSON performance report under
`.tmp/performance/`.

Available flows include homepage, league, team/player, and match-detail
journeys. Data-dependent flows accept caller-provided `PERF_*` values; they are
not tied to a seeded database. The optional authenticated setup flow reads
`PERF_TEST_EMAIL` and `PERF_TEST_PASSWORD` only from the runner environment.

Warm example:

```powershell
npm run android:perf:maestro -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --out .tmp/performance/homepage-duels-warm.md
```

Cold authenticated example:

```powershell
$env:PERF_TEST_EMAIL = '<runner-account-email>'
$env:PERF_TEST_PASSWORD = '<runner-account-password>'
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-account.yml --scope account --module homepage.account --run-type cold --out .tmp/performance/homepage-account-cold.md
```

League example:

```powershell
$env:PERF_LEAGUE_COUNTRY_ID = '<visible-country-id>'
$env:PERF_LEAGUE_ID = '<visible-league-id>'
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type warm --out .tmp/performance/leagues-matchday-warm.md
```

The runner exposes `PERF_*` variables to Maestro as `MAESTRO_PERF_*`. It removes
login credentials from target flows that do not perform authentication. Local
Maestro debug artifacts can contain resolved environment values: keep them out
of Git and delete them after credential troubleshooting.

Do not accept a measurement while React Native LogBox is visible; in that case
Maestro is measuring the overlay rather than the requested screen.

## Release smoke policy

Before public submission, install the exact internal-store artifacts on real
iOS and Android devices and verify at least:

1. cold start;
2. registration, login, password reset, and session persistence;
3. primary data screens and deep links;
4. account settings and account-deletion entry point;
5. no blocking crash or unexpected production Sentry error.

Record the result in `docs/codex/release-readiness-checklist.md`.
