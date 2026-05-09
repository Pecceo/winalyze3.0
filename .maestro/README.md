# Maestro E2E Harness

This directory contains the release-facing black-box E2E flows described in
`docs/codex/e2e-release-roadmap.md`.

## Conventions

- Flow files use `p0-XX-<journey>.yml` for release-gate flows.
- Performance flows live under `.maestro/performance/` and are not part of
  the P0 release gate.
- Keep flows small and user-facing; do not duplicate module unit or integration tests.
- Prefer stable selectors once `E2E-BUNDLE-03 Selector Contract` lands.
- Do not commit credentials, account passwords, or live Supabase secrets in YAML.
- The current Android app id is `com.tempo.testtempo`.

## Performance Homepage Flows

The homepage performance suite is intentionally separate from the P0 E2E gate.
It only pilots screens while `scripts/android-perf-maestro-runner.cjs` collects
app-specific Android logs and sends them through the BUNDLE-49 report parser.

Available flows:

- `.maestro/performance/homepage-home.yml`
- `.maestro/performance/homepage-today.yml`
- `.maestro/performance/homepage-duels.yml`
- `.maestro/performance/homepage-price.yml`
- `.maestro/performance/homepage-account.yml`

`setup-authenticated-home.yml` is an optional pre-collection setup flow for cold
sessions that need a fresh login. It reads credentials only from the runner
environment via `MAESTRO_E2E_TEST_EMAIL` / `MAESTRO_E2E_TEST_PASSWORD` or the
legacy `E2E_*` aliases. Do not put credentials in YAML or tracked env files.
Maestro debug artifacts under the local user profile may include resolved env
values after a failed run; keep those artifacts out of the repo and delete them
after local credential troubleshooting.

Warm example:

```powershell
npm run android:perf:maestro -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --out .tmp/performance/homepage-duels-warm.md
```

Cold setup example, with login outside the measured log window:

```powershell
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-price.yml --scope price --module homepage.price --run-type cold --out .tmp/performance/homepage-price-cold.md
```

The runner clears logcat by default, starts collection, runs the target Maestro
flow, waits briefly for the screen-level `perf:*:summary` line, and writes the
Markdown or JSON report. Local outputs belong under `.tmp/performance/`.
Do not accept a performance run while the React Native LogBox is visible: fix or
avoid the underlying dev-client runtime warning first, otherwise Maestro may
measure the overlay instead of the target screen.

## P0 Auth Flows

`p0-01-auth-gate.yml` clears local app state, launches the installed app, and
asserts the unauthenticated auth gate with stable selector ids. It intentionally
does not require an E2E account or seeded sports data.

`p0-02-login-session.yml` covers login with the pre-verified E2E account,
session persistence after app restart, and logout back to the auth gate.

`p0-02-register-compliance.yml` covers the negative registration path: legal
consent blocks submission, legal documents are reachable, and invalid field
values remain on the registration screen without creating an account.

## P0 Homepage Flows

`p0-03-homepage-shell-discovery.yml` logs in with the pre-verified E2E account,
smokes the authenticated homepage tabs (`Oggi`, `Duello`, `Leghe`, `WinAI`,
`Prezzi`), searches the seeded discovery term, and opens the contracted team
result.

## P0 League And Match Flows

`p0-04-league-match-journeys.yml` logs in, opens the contracted league from the
home country league list, selects the seeded upcoming and completed rounds,
expands the day groups that contain the contracted fixtures, and validates one
upcoming match tab plus the completed match empty-events state.

## P0 League Value Surfaces

`p0-05-league-value-surfaces.yml` logs in, opens the contracted league, and
validates the high-value league tabs: standings, statistics, performance,
referee, predictions, and quotes. It asserts real seeded rows or explicit
contracted interactions without depending on live row counts.

## P0 Team Player Account Details

`p0-06-team-player-account-details.yml` logs in, opens the contracted team from
home discovery, validates team statistics/formations/roster, opens the
contracted player from roster, validates player synopsis/statistics/form, and
smokes account preferences plus non-destructive account guard-rail modals.

## Data And Account Contract

Authenticated and data-dependent P0 flows must not be added until
`docs/codex/e2e-data-account-contract.md` is unblocked and
`node scripts/e2e-contract-check.cjs` passes against the chosen staging/E2E
Supabase project.

Real E2E account credentials and fixture ids belong in the runner environment,
not in Maestro YAML or tracked env files.

For the release gate, prefer `MAESTRO_E2E_*` aliases in the runner environment.
EAS Workflows exposes `MAESTRO_`-prefixed variables directly to Maestro flows;
local runs can also pass the legacy `E2E_*` names with explicit `-e` flags.

## Local Run

Prerequisites:

- Android emulator or device booted.
- Installable Android build already installed on the target.
- Maestro CLI available on `PATH`.

Useful commands:

```powershell
npm run android:emulator:start
npm run android:device:wait
npm run e2e:smoke:android
npm run e2e:p0:android
```

The full P0 gate writes local evidence to `.tmp/maestro/p0-android-junit.xml`
and `.tmp/maestro/p0-android-artifacts`.

Authenticated flow credentials must be passed by the runner. For the full gate,
load these `MAESTRO_E2E_*` values into the process before running
`npm run e2e:p0:android`:

```powershell
$env:MAESTRO_E2E_TEST_EMAIL="$env:E2E_TEST_EMAIL"
$env:MAESTRO_E2E_TEST_PASSWORD="$env:E2E_TEST_PASSWORD"
$env:MAESTRO_E2E_LEAGUE_ID="8"
$env:MAESTRO_E2E_LEAGUE_COUNTRY_ID="462"
$env:MAESTRO_E2E_LEAGUE_SEARCH_TEXT="Everton"
$env:MAESTRO_E2E_TEAM_ID="13"
$env:MAESTRO_E2E_OPPONENT_TEAM_ID="9"
$env:MAESTRO_E2E_PLAYER_ID="1826"
$env:MAESTRO_E2E_UPCOMING_FIXTURE_ID="19427211"
$env:MAESTRO_E2E_UPCOMING_ROUND="35"
$env:MAESTRO_E2E_COMPLETED_FIXTURE_ID="19427202"
$env:MAESTRO_E2E_COMPLETED_ROUND="34"
$env:MAESTRO_E2E_REFEREE_ID="15273"
$env:MAESTRO_E2E_QUOTES_FIXTURE_ID="19427212"
$env:MAESTRO_E2E_QUOTES_MARKET_ID="6"
$env:MAESTRO_E2E_QUOTES_ODD_ID="231264247110"
npm run e2e:p0:android
```

Example local invocation for individual flows, after loading the real values
from an untracked secret store:

```powershell
maestro test -e E2E_TEST_EMAIL="$env:E2E_TEST_EMAIL" -e E2E_TEST_PASSWORD="$env:E2E_TEST_PASSWORD" .maestro/p0-02-login-session.yml
maestro test .maestro/p0-02-register-compliance.yml
maestro test -e E2E_TEST_EMAIL="$env:E2E_TEST_EMAIL" -e E2E_TEST_PASSWORD="$env:E2E_TEST_PASSWORD" -e E2E_LEAGUE_SEARCH_TEXT="$env:E2E_LEAGUE_SEARCH_TEXT" -e E2E_TEAM_ID="$env:E2E_TEAM_ID" .maestro/p0-03-homepage-shell-discovery.yml
maestro test -e E2E_TEST_EMAIL="$env:E2E_TEST_EMAIL" -e E2E_TEST_PASSWORD="$env:E2E_TEST_PASSWORD" -e E2E_LEAGUE_ID="$env:E2E_LEAGUE_ID" -e E2E_LEAGUE_COUNTRY_ID="$env:E2E_LEAGUE_COUNTRY_ID" -e E2E_UPCOMING_ROUND="$env:E2E_UPCOMING_ROUND" -e E2E_UPCOMING_FIXTURE_ID="$env:E2E_UPCOMING_FIXTURE_ID" -e E2E_COMPLETED_ROUND="$env:E2E_COMPLETED_ROUND" -e E2E_COMPLETED_FIXTURE_ID="$env:E2E_COMPLETED_FIXTURE_ID" .maestro/p0-04-league-match-journeys.yml
maestro test -e E2E_TEST_EMAIL="$env:E2E_TEST_EMAIL" -e E2E_TEST_PASSWORD="$env:E2E_TEST_PASSWORD" -e E2E_LEAGUE_ID="$env:E2E_LEAGUE_ID" -e E2E_LEAGUE_COUNTRY_ID="$env:E2E_LEAGUE_COUNTRY_ID" -e E2E_OPPONENT_TEAM_ID="$env:E2E_OPPONENT_TEAM_ID" -e E2E_REFEREE_ID="$env:E2E_REFEREE_ID" -e E2E_UPCOMING_ROUND="$env:E2E_UPCOMING_ROUND" -e E2E_UPCOMING_FIXTURE_ID="$env:E2E_UPCOMING_FIXTURE_ID" -e E2E_QUOTES_FIXTURE_ID="$env:E2E_QUOTES_FIXTURE_ID" -e E2E_QUOTES_MARKET_ID="$env:E2E_QUOTES_MARKET_ID" -e E2E_QUOTES_ODD_ID="$env:E2E_QUOTES_ODD_ID" .maestro/p0-05-league-value-surfaces.yml
maestro test -e E2E_TEST_EMAIL="$env:E2E_TEST_EMAIL" -e E2E_TEST_PASSWORD="$env:E2E_TEST_PASSWORD" -e E2E_LEAGUE_SEARCH_TEXT="$env:E2E_LEAGUE_SEARCH_TEXT" -e E2E_TEAM_ID="$env:E2E_TEAM_ID" -e E2E_PLAYER_ID="$env:E2E_PLAYER_ID" .maestro/p0-06-team-player-account-details.yml
```

For a release-like APK, use the `e2e-test` EAS build profile and install the APK
on the emulator/device before running Maestro:

```powershell
npx eas-cli@latest build --platform android --profile e2e-test
npm run e2e:smoke:android
```

The `e2e-test` build profile disables Sentry sourcemap auto-upload so smoke
builds do not require release-publishing credentials.

## EAS Release Gate

The manual Android release gate lives at `.eas/workflows/e2e-p0-android.yml`.
It runs the read-only data/account contract check, builds the `e2e-test` APK
with the EAS `preview` environment, then executes all P0 flows with `retries: 0`,
JUnit output, and screen recording enabled.

Required EAS `preview` environment variables:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `E2E_TEST_EMAIL`
- `E2E_TEST_PASSWORD`

Run it manually with:

```powershell
npx eas-cli@latest workflow:run .eas/workflows/e2e-p0-android.yml
```

See `docs/codex/e2e-release-gate.md` for the flake/quarantine policy, artifact
locations, and release-candidate checklist.

If running against a development build instead, keep Metro running separately.
