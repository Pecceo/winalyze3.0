# WinAlyze Product Bible Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a source-verified, exhaustive WinAlyze Product Bible in canonical Markdown and professionally rendered DOCX form, covering current functionality, platforms, environments, recorded builds, historical evolution, technical architecture, security boundaries, and known limitations.

**Architecture:** Build an evidence ledger before writing prose, then draft the canonical Markdown in approved editorial layers. Generate the DOCX deterministically from the canonical content with a repository-local builder, render every page for visual review, and gate delivery through coverage, history, security, accessibility, and content-parity checks.

**Tech Stack:** Markdown, PowerShell, Git, Expo/React Native/TypeScript source evidence, Supabase SQL/types evidence, bundled Python 3 + `python-docx` + Pillow + lxml, LibreOffice-based `render_docx.py`, Prettier.

## Global Constraints

- The product snapshot date is **18 July 2026** and the approved application baseline is branch `codex/release-publication-prep`, commit `d35658e`; later documentation-only commits must not be described as application changes.
- The canonical language is Italian; interface labels must match the current Italian copy when the function is active.
- Deliver the same editorial content as `docs/product/WINALYZE_PRODUCT_BIBLE.md` and `docs/product/WinAlyze_Product_Bible.docx`.
- Create `docs/product/source-traceability.md` as the maintenance evidence ledger, not as a competing product manual.
- Classify every surface as **Attiva**, **Condizionale**, **Nascosta**, **In sviluppo**, **Pianificata**, **Storica**, **Dipendenza esterna**, or **Non verificata**.
- Treat current routes/screens/tests/configuration as stronger evidence than README prose; use blueprints, handoffs, and untracked WIP only for explicitly future or in-development material.
- Do not state that a translation key, unused component, or file name proves a shipped capability.
- Do not expose Supabase/Sentry/PostHog keys, credentials, test accounts, local env values, service-account contents, signing material, artifact URLs, or sensitive screenshots.
- Do not invent legal text, commercial plans, backend behavior, roadmap items, guaranteed outcomes, or platform support.
- WinAI wording must distinguish probability, bookmaker odds, edge, expected value, confidence, settled outcomes, and simulated bankroll; never imply guaranteed winnings.
- Preserve the user's existing untracked `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` changes and do not stage them.
- DOCX preset is `compact_reference_guide`: Calibri 11 pt body, left aligned, 0 pt before/6 pt after, line spacing 1.25; H1 16 pt `#2E74B5` 18/10 pt; H2 13 pt `#2E74B5` 14/7 pt; H3 12 pt `#1F4D78` 10/5 pt.
- DOCX lists use real numbering at 0.187/0.375/0.188 inches (marker/text/hanging), 4 pt after, line spacing 1.25.
- DOCX tables use 9360 DXA width, 120 DXA indent, 80/80/120/120 DXA cell margins, explicit `tblW`/`tblGrid`/`tcW`, and header fill `#E8EEF5`.
- DOCX uses US Letter portrait, 1-inch margins, an `editorial_cover` first page, real Word styles, navigable headings, page numbers, and restrained running furniture.
- Every meaningful DOCX edit batch ends with render-to-PNG and review of every page at 100% zoom.

## File Structure

- Create `docs/product/source-traceability.md` — evidence hierarchy, repository baseline, route/module/flag/build matrices, source conflicts, runtime validation notes, and final coverage ledger.
- Create `docs/product/WINALYZE_PRODUCT_BIBLE.md` — canonical Italian Product Bible with the 61 approved chapters and embedded Mermaid source for six diagrams.
- Create `scripts/docs/verify-winalyze-product-bible.ps1` — deterministic coverage, heading, route/module, placeholder, local-link, and sensitive-pattern verifier.
- Create `scripts/docs/build_winalyze_product_bible.py` — deterministic Markdown-to-DOCX builder and diagram renderer using bundled Python dependencies.
- Create `docs/product/WinAlyze_Product_Bible.docx` — generated final document.
- Use `.tmp/winalyze-product-bible/` — untracked diagram PNGs, render pages, emitted PDF, and QA reports.

The approved specification remains at `docs/superpowers/specs/2026-07-18-winalyze-product-bible-design.md` and is never rewritten by execution tasks.

---

### Task 1: Establish the evidence ledger and immutable baseline

**Files:**

- Create: `docs/product/source-traceability.md`
- Reference: `docs/superpowers/specs/2026-07-18-winalyze-product-bible-design.md`
- Reference: `CLAUDE.md`
- Reference: `README.md`

**Interfaces:**

- Consumes: approved specification, current Git state, route/module inventories.
- Produces: stable evidence identifiers (`SRC-*`, `ROUTE-*`, `MODULE-*`, `BUILD-*`, `FLAG-*`) used by every later drafting task.

- [ ] **Step 1: Reconfirm execution scope without touching user-owned files**

Run:

```powershell
git status --short
git rev-parse HEAD
git show -s --format="%H %ad %s" --date=iso-strict d35658e
```

Expected: `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` remain untracked; `d35658e` resolves; no product source file is modified by this documentation task.

- [ ] **Step 2: Record the source hierarchy and evidence schema**

Create `docs/product/source-traceability.md` with these exact top-level sections:

```markdown
# WinAlyze Product Bible — Source Traceability

## Snapshot

## Evidence hierarchy

## Status taxonomy

## Route inventory

## Module inventory

## Feature-flag inventory

## Platform and environment inventory

## Build and release inventory

## Supabase and data inventory

## Cross-cutting behavior inventory

## Source conflicts and resolutions

## Runtime visual validation

## Product Bible coverage matrix

## Final audit record
```

Under `Snapshot`, record snapshot date, application commit `d35658e`, documentation branch, current app version `1.0.0`, Expo SDK `54.0.35`, React Native `0.81.5`, React `19.1.0`, TypeScript `5.9.3`, and Node floor `20.19.0`.

- [ ] **Step 3: Capture reproducible inventory counts**

Run:

```powershell
$routeFiles = @(rg --files app -g '*.tsx' -g '*.ts' | Where-Object { $_ -notmatch '__tests__|components|constants|types|utils' })
$moduleReadmes = @(rg --files src/modules -g README.md)
$italianBundles = @(rg --files src/modules -g it.json)
$migrations = @(rg --files supabase/migrations -g '*.sql')
$tests = @(rg --files app src -g '*.test.ts' -g '*.test.tsx' -g '*.spec.ts' -g '*.spec.tsx')
"ROUTE_LAYOUT_FILES=$($routeFiles.Count)"
"MODULE_READMES=$($moduleReadmes.Count)"
"MODULE_IT_JSON=$($italianBundles.Count)"
"MIGRATIONS=$($migrations.Count)"
"TEST_FILES=$($tests.Count)"
npm run module:list
```

Expected baseline: 79 route/layout files, 25 module README files, 33 Italian module bundles, 60 SQL migrations, 372 unit/integration test files, and 30 module-runner scopes. Record counts as snapshot evidence, not timeless guarantees.

- [ ] **Step 4: Populate route and module tables**

For each route/layout file, add columns `ID`, `Path`, `Kind`, `Current reachability`, `Resolved screen`, `Status`, `Primary evidence`. For each module-runner scope, add columns `ID`, `Scope`, `Public entry point`, `Route consumer`, `README`, `Tests`, `Status`.

Use exact repository paths with `/` separators. Do not collapse alias routes; mark legacy/standalone wrappers separately.

- [ ] **Step 5: Verify and commit the ledger skeleton**

Run:

```powershell
npx prettier --write docs/product/source-traceability.md
npx prettier --check docs/product/source-traceability.md
git diff --check -- docs/product/source-traceability.md
```

Expected: Prettier passes and Git reports no whitespace errors.

Commit:

```powershell
git add -- docs/product/source-traceability.md
git commit -m "docs: inventory Product Bible evidence"
```

---

### Task 2: Reconstruct platforms, environments, builds, and functional milestones

**Files:**

- Modify: `docs/product/source-traceability.md`
- Reference: `app.json`
- Reference: `app.config.js`
- Reference: `eas.json`
- Reference: `package.json`
- Reference: `android/app/src/main/AndroidManifest.xml`
- Reference: `docs/codex/release-readiness-checklist.md`
- Reference: `docs/codex/release-config-policy.md`
- Reference: `docs/codex/status.md`
- Reference: Git history from 2025-09 through 2026-07-18

**Interfaces:**

- Consumes: `BUILD-*` and platform tables from Task 1.
- Produces: verified build timeline and platform/environment matrix consumed by Product Bible chapters 5–9 and 58–59.

- [ ] **Step 1: Verify platform declarations and native differences**

Run:

```powershell
rg -n '"version"|"runtimeVersion"|"supportsTablet"|"orientation"|"scheme"|"output"|"permissions"|"blockedPermissions"' app.json
rg -n 'development|staging|e2e-test|production|channel|environment|autoIncrement|track' eas.json
rg -n 'uses-permission|intent-filter|winalyze' android/app/src/main/AndroidManifest.xml
rg -n 'Platform\.OS|Platform\.select|process\.env\.EXPO_OS' app src -g '*.ts' -g '*.tsx'
```

Record declared support separately from tested/distributed support. iOS is Expo/EAS-only; Android has a committed native project; web uses Metro static output; portrait is the configured orientation; iOS declares tablet support; Android release permission policy allows `INTERNET` and `VIBRATE` and blocks microphone recording.

- [ ] **Step 2: Build the environment matrix**

Create rows for `development`, `staging`, `e2e-test`, and `production` with distribution, EAS environment, channel, platform artifact type, runtime public configuration, Sentry behavior, and intended audience. Never copy actual env values.

- [ ] **Step 3: Build the recorded release table**

Create verified rows for:

- iOS `1.0.0 (3)` — 2026-06-02/06, production build and initial TestFlight submission.
- iOS `1.0.0 (4)` — 2026-06-12, commit `e9dee22`.
- iOS `1.0.0 (5)` — 2026-06-16, commit `2acaf13`.
- iOS `1.0.0 (6)` — 2026-06-23, commit `825b158`.
- iOS `1.0.0 (7)` — 2026-06-25, commit `8c75283`.
- iOS `1.0.0 (8)` — 2026-06-29, commit `558cf68`.
- iOS build number `9` — consumed by an interrupted multi-platform attempt; not treated as a successfully distributed build.
- iOS `1.0.0 (10)` — 2026-07-07, commit `cf479c2`.
- iOS `1.0.0 (11)` — 2026-07-09, commit `ed66fb0`.
- iOS `1.0.0 (12)` — 2026-07-15, commit `7d551dd`.
- Android `1.0.0 (4)` — 2026-06-02/06, initial internal upload.
- Android `1.0.0 (5)` — 2026-06-29, source commit `3ed0172`.
- Android `1.0.0 (6)` — 2026-07-07, commit `cf479c2`.
- Android `1.0.0 (7)` — 2026-07-09, commit `ed66fb0`.
- Android `1.0.0 (8)` — 2026-07-15, commit `7d551dd`.

For rows whose first source commit is not explicitly named in the checklist, label the commit attribution as “not recorded in the release checklist” rather than inferring it from proximity.

- [ ] **Step 4: Verify milestone diffs**

Run `git show --stat --oneline` and `git diff --name-status <previous>..<current>` for each named commit. Summarize only user-visible or release-contract differences. Record tooling-only changes as operational changes, not product capabilities.

- [ ] **Step 5: Record the functional-history milestones**

At minimum, verify and record: leagues research creation, leagues performance redesign, leagues predictions creation and later removal/migration, player synopsis redesign, auth/compliance hardening, account deletion/preferences, homepage release-surface cleanup, route/error-contract hardening, WinAI homepage read models, team/player SQL read models, performance automation, TestFlight/Play internal distribution, and July 2026 season-scope/read-model updates.

- [ ] **Step 6: Verify and commit the version evidence**

Run Prettier and `git diff --check`, then commit only the ledger:

```powershell
git add -- docs/product/source-traceability.md
git commit -m "docs: reconstruct WinAlyze version history"
```

---

### Task 3: Verify authentication, homepage, WinAI, and account behavior

**Files:**

- Modify: `docs/product/source-traceability.md`
- Reference: `app/_layout.tsx`
- Reference: `app/auth/**`
- Reference: `app/homepage/**`
- Reference: `src/app-lib/root-layout/**`
- Reference: `src/core/auth/**`
- Reference: `src/modules/auth/**`
- Reference: `src/modules/homepage/home/**`
- Reference: `src/modules/homepage/today/**`
- Reference: `src/modules/homepage/duels/**`
- Reference: `src/modules/homepage/winai/**`
- Reference: `src/modules/homepage/account/**`
- Reference: `src/modules/homepage/price/**`

**Interfaces:**

- Consumes: route inventory and status taxonomy.
- Produces: evidence packets `AUTH-*`, `HOME-*`, `WINAI-*`, and `ACCOUNT-*` for Product Bible chapters 10–19.

- [ ] **Step 1: Trace bootstrap and session routing**

Map app bootstrap, environment validation, auth provider, persisted session, biometric availability, initial redirect, deep-link handling, and bootstrap failure UI. Record exact route destinations for signed-in, signed-out, confirmation, and recovery flows.

- [ ] **Step 2: Trace every authentication journey**

Verify login, password visibility, biometric button conditions, registration fields, country selector, birth-date selector, legal consent, confirmation email, forgotten-password request, recovery-token parsing, reset password, error mapping, rate limiting, and legal screens. Distinguish six-language account coverage from the auth module's currently registered language coverage.

- [ ] **Step 3: Verify primary homepage navigation**

Use `app/homepage/(tabs)/_layout.tsx` as the navigation authority. Record the current five visible tabs in order: `Oggi`, `Duello`, `Leghe`, `WinAI`, `Account`. Record `price` as implemented but hidden with `href: null` and default flag disabled.

- [ ] **Step 4: Trace Home/Leghe and Oggi**

Verify country grouping, league counts, favorites persistence, recent searches, cross-entity search for teams/players/referees, date navigation, calendar, daily match grouping, live/finished labels, collapsed league sections, empty/error behavior, and match navigation.

- [ ] **Step 5: Trace Duello**

Verify the five-step home/away league/team wizard, cross-league warning, swap/reset, fixture resolution, ad-hoc comparison, compare/analysis/formations/duels subviews, persistence behavior, and feature flags.

- [ ] **Step 6: Trace WinAI**

Verify scan phases (`idle`, `searching`, `reveal`, `ready`, `error`), search fan-out, valuebet pagination and filters, market/selection copy, value tiers, edge/EV/confidence display, match navigation, settled bankroll history, fixed-stake versus value-stake strategies, metric definitions, schedina risk profiles, independence constraints, empty/error/fallback states, and return-to-valuebets navigation state.

- [ ] **Step 7: Trace Account**

Verify profile header, plan lookup, birth-date editing, light/dark/system theme, six languages, preference rollback on failure, biometric enable/disable, change email, change password, backup-code visibility gate, permanent account deletion contract, legal links, logout, and error-state mapping. Mark any menu item hidden by a flag rather than describing it as visible.

- [ ] **Step 8: Record evidence and commit**

For each packet, cite route, screen, service, Italian copy, and at least one behavioral test. Run Prettier/whitespace checks and commit:

```powershell
git add -- docs/product/source-traceability.md
git commit -m "docs: verify WinAlyze entry and homepage flows"
```

---

### Task 4: Verify all league surfaces

**Files:**

- Modify: `docs/product/source-traceability.md`
- Reference: `app/league/**`
- Reference: `src/app-lib/league/**`
- Reference: `src/modules/leagues/matchday/**`
- Reference: `src/modules/leagues/standings/**`
- Reference: `src/modules/leagues/teams/**`
- Reference: `src/modules/leagues/statistics/**`
- Reference: `src/modules/leagues/performance/**`
- Reference: `src/modules/leagues/referee/**`
- Reference: `src/modules/leagues/quotes/**`
- Reference: `src/modules/leagues/research/**`
- Reference: `docs/predictions-optimization.md`
- Reference: `docs/blueprints/leagues/predictions-module-blueprint.md`

**Interfaces:**

- Consumes: `MODULE-*`, `FLAG-*`, and season-scope evidence.
- Produces: evidence packets `LEAGUE-HEADER`, `LEAGUE-MATCHDAY`, `LEAGUE-STANDINGS`, `LEAGUE-TEAMS`, `LEAGUE-STATS`, `LEAGUE-PERF`, `LEAGUE-REF`, `LEAGUE-QUOTES`, `LEAGUE-RESEARCH`, and `LEAGUE-PRED-HISTORY`.

- [ ] **Step 1: Verify the league shell**

Trace league header read model, current/selected season, season selector, hidden-league recovery, background treatment, tab order, route flags, and scope propagation.

- [ ] **Step 2: Verify Giornata and Classifica**

Document round selection, round-grid behavior for leagues/cups, previous/next prefetch, day grouping, score emphasis, median 1X2 future odds, four standings views, sortable columns, colored zones, form dots, and team navigation.

- [ ] **Step 3: Verify Squadre and Statistiche**

Document team carousel/paging, alphabetical order, standings/form/next-fixture panel, thumbnail strip, team navigation, team/player mode, categories, podium, positions 4–10, full-data behavior, partial failures, minimum sample rules, and current absence of the removed “Mostra Altro” runtime flow.

- [ ] **Step 4: Verify Rendimenti and Arbitri**

Document category heat grid, rank direction, general/home/away views, reduced-sample badge, sorting, two-team comparison, persisted selection, discipline/results modes, metric sorting, league baselines, home/away referee splits, and betting-analysis caveats.

- [ ] **Step 5: Verify Quote and Ricerca**

Document the match → category → market flow, persisted/sanitized session, bookmaker outcome normalization, player-name/line handling, reset, research categories, position and threshold filters, pressure scoring, delay/volume interpretation, three detail modals, and navigation to player/match.

- [ ] **Step 6: Reconcile Predictions history**

Prove that no current `src/modules/leagues/predictions` or league tab route exists. Describe its historical creation and quality runtime only in the history chapter, then connect its data/read-model evolution to current WinAI without claiming one-to-one feature parity.

- [ ] **Step 7: Record evidence and commit**

Require one current screen source, one data source, one Italian copy source, and one test source per active league surface. Resolve README/code conflicts in the dedicated ledger section. Commit only the ledger.

---

### Task 5: Verify match lifecycle and every pre/post-match surface

**Files:**

- Modify: `docs/product/source-traceability.md`
- Reference: `app/match/**`
- Reference: `src/app-lib/match/**`
- Reference: `src/modules/match/upcoming/analysis/**`
- Reference: `src/modules/match/upcoming/compare/**`
- Reference: `src/modules/match/upcoming/officials/**`
- Reference: `src/modules/match/upcoming/combined-formations/**`
- Reference: `src/modules/match/completed/events/**`
- Reference: `src/modules/match/completed/statistics/**`
- Reference: `src/modules/match/completed/formations/**`
- Reference: `src/modules/match/completed/ball-coordinates/**`

**Interfaces:**

- Consumes: route resolver and feature-flag evidence.
- Produces: `MATCH-LIFECYCLE`, `MATCH-UPCOMING-*`, and `MATCH-COMPLETED-*` packets for chapters 30–33.

- [ ] **Step 1: Verify resolver and tab availability**

Trace standalone/alias routes, header read model, fixture status normalization, upcoming/live/completed resolution, missing-route recovery, hidden league behavior, and state-dependent tab availability.

- [ ] **Step 2: Verify pre-match Compare and Analysis**

Document all/last5/last10 comparison, For/Against cards, expected home/match/away values, possession, U/O Squadra, U/O Partita, 1X2, location filters, stat selectors, performed/conceded mode, half-line normalization, pagination, and lack of match navigation from analysis cards.

- [ ] **Step 3: Verify Officials/Formations and unavailable players**

Document official → frequent fallback, ratings, official/probable/estimated labels, unavailable player split, player interaction differences between FT and non-FT, lazy stats modal, and data-unavailable states.

- [ ] **Step 4: Verify Duelli giocatore**

Document metric pills, referee severity context, pitch/zone geometry, duel lines, selected/opposing player emphasis, empirical-Bayes shrinkage explanation at user-safe depth, recent hit rate, foul/tackle/card probability thresholds, and “best angles” selection limits.

- [ ] **Step 5: Verify completed Events and Statistics**

Document half grouping, home/away alignment, goal/card/substitution/VAR/own-goal handling, minute labels, stat ordering, comparative bars, feature-disabled/loading/error/empty states, and read-only behavior.

- [ ] **Step 6: Verify completed Formations and Shot Map**

Document pitch formations, away inversion, ratings/MVP, substitutions filter and post-sub events, player modal/navigation, xG/xGOT summary, pitch versus goal views, shot size/color/outcome, team filter, geometry, and shot detail modal.

- [ ] **Step 7: Record evidence and commit**

Add exact state-dependent availability and feature flags to the coverage matrix. Run format checks and commit only the ledger.

---

### Task 6: Verify team, player, referee, and competition-scope behavior

**Files:**

- Modify: `docs/product/source-traceability.md`
- Reference: `app/team/**`
- Reference: `app/player/**`
- Reference: `app/referee/**`
- Reference: `src/app-lib/team/**`
- Reference: `src/app-lib/player/**`
- Reference: `src/modules/team/**`
- Reference: `src/modules/player/**`
- Reference: referee profile implementation resolved from `app/referee/[id]/index.tsx`

**Interfaces:**

- Consumes: league-season scope and route-header evidence.
- Produces: `TEAM-*`, `PLAYER-*`, and `REFEREE-PROFILE` packets for chapters 34–38.

- [ ] **Step 1: Verify team scope and shell**

Document team header, league/season selection, cross-season scope, tab propagation, overview query orchestration, and route recovery.

- [ ] **Step 2: Verify team Overview and Matches**

Document form streak/record/win rate, next fixture, performance highlights, leaders, last5/last10/season insights, upcoming/played sections, next-match badge, sorting, and match navigation.

- [ ] **Step 3: Verify team Statistics, Roster, and Ideal Formation**

Document all/home/away stats, league rank coloring, possession/shot summary, for/against KDE heatmaps, roster summary, search debounce, role filters/counts/colors, coach entry, player navigation, formation sample size, captain and positional colors.

- [ ] **Step 4: Verify player shell and Synopsis**

Document competition scope, core versus secondary loading gates, season rating hero, outfield/goalkeeper tiles, secondary stats, superpower ranking medals, Europe rank, position-rating field, role normalization, pro/con evidence/confidence, sidelined data, and local degradation.

- [ ] **Step 5: Verify player Statistics and Form**

Document all/home/away, average/per90 fallback, rank badges, grouped stat cards, limit and appearance filters, rating trend, starter/sub/out employment, W/D/L result, match detail modal, caching and prefetch.

- [ ] **Step 6: Verify referee profile**

Trace the exact current screen, data source, metrics, match history, navigation entry points, empty/error behavior, and distinction from the league-level referee ranking.

- [ ] **Step 7: Record evidence and commit**

Update the coverage matrix, resolve stale README statements, run formatting checks, and commit only the ledger.

---

### Task 7: Verify cross-cutting architecture, Supabase, security, and runtime visuals

**Files:**

- Modify: `docs/product/source-traceability.md`
- Reference: `src/core/**`
- Reference: `src/shared/**`
- Reference: `src/app-lib/**`
- Reference: `supabase/config.toml`
- Reference: `supabase/functions/delete-account/**`
- Reference: `supabase/migrations/**`
- Reference: `src/types/supabase.ts`
- Reference: `.github/workflows/**`
- Reference: `.maestro/**`
- Reference: `docs/testing-taxonomy.md`
- Reference: `docs/Performance.md`
- Reference: `docs/codex/e2e-release-gate.md`

**Interfaces:**

- Consumes: all feature packets and current repository configuration.
- Produces: `CROSS-*`, `ARCH-*`, `DATA-*`, `SEC-*`, and `QA-*` evidence for chapters 39–57.

- [ ] **Step 1: Invoke the required Supabase skill and map data contracts**

Read `supabase:supabase` before any Supabase-specific action. Map public client creation, env precedence, auth persistence, PostgREST reads, RPCs, Edge Function invocation, Zod adapters, RLS-related guarantees that are actually proven, and the known `team_xg_stats` empty-data risk from the current handoff as an in-development/externally supplied note.

- [ ] **Step 2: Map theme, i18n, accessibility, and haptics**

Verify system/light/dark modes, local persistence, six supported product locales, module registration coverage, accessibility roles/labels in representative complex screens, safe-area behavior, list virtualization, and haptic feedback points. Do not claim a formal accessibility certification.

- [ ] **Step 3: Map cache and failure behavior**

Document QueryClient defaults, MMKV/AsyncStorage persistence, readiness gates, stale times by example, prefetch patterns, retry/timeout/abort contracts, shared QueryState, best-effort secondary data, and what the app does not guarantee offline.

- [ ] **Step 4: Map analytics, logging, Sentry, and privacy**

Verify event context/privacy rules, logger behavior by environment, Sentry setup, public runtime configuration, sensitive-data exclusions, and the difference between telemetry capability and external project availability.

- [ ] **Step 5: Map feature flags and release controls**

Enumerate every exported flag helper, defaults, global/per-feature kill switches, remote getter binding, price default false, and surface-specific gates. Record any route whose wrapper and screen disagree, then resolve using current runtime behavior/tests.

- [ ] **Step 6: Map test and performance evidence**

Document unit/integration conventions, 30 module verification scopes, repository gates, Maestro P0 journeys, Android performance instrumentation, baseline limitations, Flashlight pilot, and the latest recorded full-suite result (391 suites, 1396 passed tests, one skipped suite/test on 2026-07-15) as historical release evidence rather than a fresh result.

- [ ] **Step 7: Attempt runtime visual validation**

Use the Expo/browser skills only after reading their instructions. Start the web app without changing configuration and inspect public/auth screens plus any data-backed screens available with the existing authorized local environment. Capture screenshots only when they contain no secrets or personal data. If boot, auth, or backend access prevents reliable inspection, record the exact limitation in `Runtime visual validation` and use code-derived diagrams instead; do not fabricate screenshots.

- [ ] **Step 8: Record evidence and commit**

Update the ledger with cross-cutting packets and runtime outcome. Run Prettier/whitespace checks and commit only the ledger.

---

### Task 8: Draft Product Bible Parts I–IV

**Files:**

- Create: `docs/product/WINALYZE_PRODUCT_BIBLE.md`
- Reference: `docs/product/source-traceability.md`
- Reference: approved specification chapters 1–19

**Interfaces:**

- Consumes: `SRC-*`, `BUILD-*`, `AUTH-*`, `HOME-*`, `WINAI-*`, and `ACCOUNT-*` packets.
- Produces: canonical chapters 1–19 and Mermaid sources `DIAG-NAV`, `DIAG-AUTH`, `DIAG-WINAI`.

- [ ] **Step 1: Create the canonical heading structure**

Start with title, “Stato del prodotto al 18 luglio 2026,” scope notice, reading paths, and state legend. Create Parts I–XI and all 61 approved chapter headings before writing body content so coverage can be tested mechanically.

- [ ] **Step 2: Write identity and product boundaries**

Explain WinAlyze as an Expo/React Native football-analysis product combining discovery, match/league/team/player analysis, WinAI signals, account/auth, and Supabase-backed data. State that it is informational/analytical, not a gaming operator, and that forecasts/odds do not guarantee outcomes.

- [ ] **Step 3: Write versions/platforms/environments**

Translate the verified matrix into readable prose plus compact tables. Separate declared web support from store-tested mobile distribution. Explain semantic version versus build number, EAS remote auto-increment, runtime version policy, channels, and recorded releases.

- [ ] **Step 4: Write authentication and navigation**

Use the standard function schema for each auth journey. Include prerequisites, validation, success/error states, biometric conditions, session behavior, legal consent, deep links, and recovery.

- [ ] **Step 5: Write Homepage/Oggi/Leghe/Duello**

Describe every visible action and state, then add technical notes on persistence, search debounce/abort, query caching, navigation targets, and flags.

- [ ] **Step 6: Write WinAI and Account**

Explain WinAI metrics and workspace semantics with risk-safe wording. Describe account preferences/security/legal/deletion, and separate visible items from gated/hidden ones. Explain hidden pricing and the current free-release policy without presenting checkout as available.

- [ ] **Step 7: Add three Mermaid diagrams**

Embed fenced Mermaid source for navigation, auth/session, and WinAI scan/workspace flow. Each diagram must have an adjacent prose description containing the same information for accessibility and DOCX conversion.

- [ ] **Step 8: Verify and commit Parts I–IV**

Run Prettier, the partial verifier in heading-only mode, secret-pattern scan, and `git diff --check`. Commit the Markdown and any ledger cross-links together.

---

### Task 9: Draft Product Bible Parts V–VII

**Files:**

- Modify: `docs/product/WINALYZE_PRODUCT_BIBLE.md`
- Modify: `docs/product/source-traceability.md`

**Interfaces:**

- Consumes: all `LEAGUE-*`, `MATCH-*`, `TEAM-*`, `PLAYER-*`, and `REFEREE-*` packets.
- Produces: canonical chapters 20–38 and Mermaid source `DIAG-MATCH-LIFECYCLE`.

- [ ] **Step 1: Write the complete Area Lega**

Use one subsection per active tab and the standard function schema. Include controls, data semantics, navigation, loading/error/empty states, cache/persistence, season scope, flags, limitations, and current-versus-historical distinctions.

- [ ] **Step 2: Write the match resolver and lifecycle**

Explain how fixture status affects route and tab behavior. Add the upcoming → live → completed Mermaid flow and an equivalent textual sequence.

- [ ] **Step 3: Write all pre-match functions**

Cover compare, analysis, formations/officials, unavailable players, and player duels without omitting any selector, filter, probability interpretation, fallback, or state-dependent player interaction.

- [ ] **Step 4: Write all post-match functions**

Cover events, stats, formations/substitutions/MVP, and shot maps with xG/xGOT semantics and geometry limitations.

- [ ] **Step 5: Write Team, Player, and Referee profiles**

Explain shell/scope first, then every tab. Keep league-level referee ranking distinct from the standalone referee profile.

- [ ] **Step 6: Update traceability and commit**

Mark chapters 20–38 as drafted only after each has at least one route/screen source, one data/contract source, and one test or explicit evidence limitation. Run checks and commit.

---

### Task 10: Draft Product Bible Parts VIII–XI and all reference material

**Files:**

- Modify: `docs/product/WINALYZE_PRODUCT_BIBLE.md`
- Modify: `docs/product/source-traceability.md`

**Interfaces:**

- Consumes: `CROSS-*`, `ARCH-*`, `DATA-*`, `SEC-*`, `QA-*`, `BUILD-*`, and source-conflict resolutions.
- Produces: canonical chapters 39–61 and Mermaid sources `DIAG-ARCH`, `DIAG-RELEASES`.

- [ ] **Step 1: Write cross-cutting behavior**

Explain theme, languages, accessibility, haptics, caching/persistence, network degradation, QueryState, telemetry, logging, Sentry, feature flags, and kill switches. State guarantees narrowly and list verified limitations.

- [ ] **Step 2: Write architecture and data flow**

Explain route/core/shared/module boundaries, public barrels, TanStack Query, Supabase client/Auth/Postgres/RPC/Edge Functions, Zod/types, read models, and error contracts. Add the architecture Mermaid diagram plus textual equivalent.

- [ ] **Step 3: Write testing, performance, and release operations**

Explain module verification, repository gates, Maestro, performance tooling, EAS build/submit, mobile distribution history, and what remains externally controlled.

- [ ] **Step 4: Write security, privacy, compliance, and limits**

Describe session/biometric/delete-account behavior, permission policy, env/secret policy, legal-link boundaries, responsible-gaming framing, data completeness limits, predictive uncertainty, known backend/data risks, and external dependencies.

- [ ] **Step 5: Write evolution and historical timeline**

Add a chronological narrative and compact build table. Distinguish shipped build history, code milestones, replaced predictions work, hidden pricing, planned key migration/force-update considerations, and current work-in-progress.

- [ ] **Step 6: Write glossary and feature matrix**

Define football/statistics/betting/technical terms actually used. Add a matrix with columns `Area`, `Function`, `Status`, `Platforms`, `Authentication`, `Primary dependency`, `Chapter`.

- [ ] **Step 7: Add release timeline and finalize source appendix**

Embed the release Mermaid timeline with accessible prose. Add a concise methodology/source appendix in the Product Bible and keep path-level evidence in the ledger.

- [ ] **Step 8: Run full editorial checks and commit**

Run Prettier, link checks, sensitive-pattern checks, heading coverage, route/module coverage, duplicate-heading scan, and `git diff --check`. Commit Markdown and ledger.

---

### Task 11: Implement the deterministic Product Bible verifier

**Files:**

- Create: `scripts/docs/verify-winalyze-product-bible.ps1`
- Test: `docs/product/WINALYZE_PRODUCT_BIBLE.md`
- Test: `docs/product/source-traceability.md`

**Interfaces:**

- Consumes: canonical Markdown, traceability ledger, live route inventory, module-runner output.
- Produces: exit code 0 and a summary containing `PRODUCT_BIBLE_VERIFY_PASS`; any missing coverage or sensitive pattern produces exit code 1 with exact failures.

- [ ] **Step 1: Create the verifier with exact gates**

Implement a PowerShell script with parameters `-BiblePath` and `-TracePath`, defaulting to the two product files. It must:

1. fail if either file is missing or empty;
2. require Parts I–XI and chapter headings 1–61;
3. require all eight status labels;
4. require every non-test route/layout path in the traceability ledger;
5. run `node scripts/module-runner.js list` and require every returned scope in the ledger;
6. fail on common unfinished-work markers (the four conventional markers formed by `T`+`BD`, `T`+`ODO`, `FIX`+`ME`, and `X`+`XX`), unresolved template expressions matching `\{\{[^}]+\}\}`, or insertion prompts matching `\[insert[^\]]+\]` outside fenced code;
7. fail on sensitive patterns `sb_secret_`, `service_role`, `sntrys_`, private-key headers, obvious JWT literals, or assignments containing password/token/key values;
8. validate every relative Markdown link target that points inside the repository;
9. require six Mermaid blocks and six adjacent textual descriptions;
10. print counts for routes, modules, chapters, sources, and links.

- [ ] **Step 2: Prove the verifier detects a missing chapter**

Copy the Bible to `.tmp/winalyze-product-bible/negative-missing-chapter.md`, remove chapter 61 in the temporary copy, and run the verifier against it.

Expected: exit code 1 and an error naming chapter 61.

- [ ] **Step 3: Prove the verifier detects a sensitive pattern**

Append the synthetic string `sb_secret_NOT_A_REAL_KEY` to a second temporary copy and run the verifier.

Expected: exit code 1 and an error naming the secret-pattern gate. Delete neither user data nor tracked files; temporary fixtures remain under `.tmp`.

- [ ] **Step 4: Run the positive verification**

Run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/docs/verify-winalyze-product-bible.ps1
```

Expected: exit code 0 and `PRODUCT_BIBLE_VERIFY_PASS`.

- [ ] **Step 5: Commit the verifier**

Run format/whitespace checks and commit the script alone with `test(docs): verify Product Bible coverage`.

---

### Task 12: Build the professional DOCX and diagrams

**Files:**

- Create: `scripts/docs/build_winalyze_product_bible.py`
- Create: `docs/product/WinAlyze_Product_Bible.docx`
- Read: `docs/product/WINALYZE_PRODUCT_BIBLE.md`
- Read: `docs/product/source-traceability.md`
- QA output: `.tmp/winalyze-product-bible/diagrams/*.png`

**Interfaces:**

- Consumes: verified canonical Markdown and the exact `compact_reference_guide` token map.
- Produces: deterministic DOCX, six accessible diagram PNGs, and console summary `DOCX_BUILD_PASS sections=<N> tables=<N> diagrams=6`.

- [ ] **Step 1: Invoke and read the documents skill references**

Read the full `documents` skill plus `tasks/create_edit.md`, `tasks/verify_render.md`, `references/design_presets.md`, `references/header_templates.md`, `tasks/accessibility_a11y.md`, `tasks/navigation_internal_links.md`, `tasks/toc_workflow.md`, and `tasks/privacy_scrub_metadata.md`. Use the bundled workspace Python, never system Python.

- [ ] **Step 2: Implement the builder interfaces**

Implement these exact Python contracts:

- immutable `Block` dataclass with `kind: Literal["heading", "paragraph", "bullet", "number", "table", "code", "diagram"]`, `level: int`, `text: str`, and `rows: Sequence[Sequence[str]]` defaulting to an empty tuple through `field(default_factory=tuple)`;
- `parse_markdown(path: Path) -> list[Block]` parses the approved Markdown subset and raises `ValueError` with a source line number for malformed tables, heading-level jumps, unclosed fences, or unnamed diagrams;
- `render_diagrams(blocks: list[Block], output_dir: Path) -> dict[str, Path]` returns exactly six diagram IDs mapped to PNG paths and raises `ValueError` for duplicate/missing IDs;
- `configure_document(document: Document) -> None` applies page geometry, styles, numbering, colors, table defaults, language, and update-field settings;
- `add_editorial_cover(document: Document, snapshot_date: str) -> None` creates the approved cover with explicit typography and spacing;
- `add_navigation_and_toc(document: Document) -> None` inserts TOC, internal navigation bookmarks, running header, and page fields;
- `add_blocks(document: Document, blocks: list[Block], diagrams: dict[str, Path]) -> None` converts every parsed block without discarding text;
- `audit_docx_structure(path: Path) -> dict[str, int]` opens the generated package, validates the structural gates, and returns counts for headings, tables, lists, images, bookmarks, and fields;
- `build(source: Path, traceability: Path, output: Path, work_dir: Path) -> None` performs parse, diagram render, DOCX generation, structural audit, and atomic replacement of the final output.

The parser must preserve headings, paragraphs, real bullets/numbers, Markdown tables, fenced code, emphasis, links, and the six named Mermaid diagrams. The diagram renderer must create 1600-pixel-wide PNGs with Pillow, high-contrast text, consistent colors, no clipped nodes, and a textual alt description derived from the adjacent prose.

- [ ] **Step 3: Implement Word-native styling**

Apply all global token values explicitly. Add editorial cover, document subtitle, snapshot date, version, reading-path callout, real Heading 1–3 styles, page breaks before Parts, keep-with-next for headings, widow/orphan control, real list definitions, fixed table geometry, table header repetition, restrained callouts, running header, footer page fields, internal bookmarks, and a navigable TOC.

- [ ] **Step 4: Add structural audits to the builder**

Fail the build if there are fewer than 61 chapter headings, not exactly six diagrams, a table width differs from 9360 DXA without a named override, a heading uses direct formatting instead of a style, list paragraphs lack numbering properties, or the generated DOCX is empty.

- [ ] **Step 5: Build with the bundled Python runtime**

Run:

```powershell
& 'C:\Users\rikip\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' scripts/docs/build_winalyze_product_bible.py --source docs/product/WINALYZE_PRODUCT_BIBLE.md --trace docs/product/source-traceability.md --output docs/product/WinAlyze_Product_Bible.docx --work-dir .tmp/winalyze-product-bible
```

Expected: exit code 0, six PNGs under `.tmp`, non-empty DOCX, and `DOCX_BUILD_PASS`.

- [ ] **Step 6: Run preset, heading, field, image, and accessibility audits**

Use the packaged documents-skill scripts with the bundled Python runtime. Save JSON/text reports under `.tmp/winalyze-product-bible/qa/`. Any missing table header, missing image alt text, broken heading ladder, or inconsistent page geometry must be fixed in the builder and rebuilt.

- [ ] **Step 7: Commit builder and generated DOCX**

After structural audits pass, run `git diff --check` for the script, stage only builder and final DOCX, and commit with `docs: generate WinAlyze Product Bible document`.

---

### Task 13: Render, inspect, reconcile, and complete the delivery audit

**Files:**

- Modify if needed: `docs/product/WINALYZE_PRODUCT_BIBLE.md`
- Modify if needed: `docs/product/source-traceability.md`
- Modify if needed: `scripts/docs/build_winalyze_product_bible.py`
- Regenerate: `docs/product/WinAlyze_Product_Bible.docx`
- QA output: `.tmp/winalyze-product-bible/render/**`

**Interfaces:**

- Consumes: all final artifacts and verifier/builder outputs.
- Produces: proven content parity, complete render QA, final audit record, and clean scoped Git status.

- [ ] **Step 1: Render every DOCX page**

Run the packaged `render_docx.py` with `--emit_pdf`, using the bundled Python and a clean output directory under `.tmp/winalyze-product-bible/render/`.

Expected: one PNG per DOCX page and a non-empty PDF used only for QA.

- [ ] **Step 2: Inspect every page at 100% zoom**

Review every PNG, not a sample. Check cover balance, TOC, headers/footers, page numbers, heading breaks, orphaned headings, table wrapping, clipped cells, diagram legibility, glyphs, hyperlinks, callouts, excessive blank space, and final-page completeness. Record page-specific pass/fix notes in `Final audit record`.

- [ ] **Step 3: Iterate after any defect**

Fix the canonical Markdown for content problems and the builder for layout problems. Rebuild, rerun structural audits, rerender, and reinspect every page after each layout-sensitive batch. Do not patch the binary DOCX manually.

- [ ] **Step 4: Verify Markdown/DOCX semantic parity**

Extract DOCX paragraph/table text with bundled Python and compare normalized headings, chapter numbers, tables, list items, and diagram alt descriptions against the canonical Markdown. Explain expected differences limited to cover furniture, TOC fields, page furniture, and Mermaid source versus rendered diagrams.

- [ ] **Step 5: Run privacy and final accessibility checks**

Scrub document metadata, rerun accessibility audit, confirm all six diagram images have meaningful alt text, verify table headers repeat, and rerender once more after any OOXML change.

- [ ] **Step 6: Run the full completion gate**

Run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/docs/verify-winalyze-product-bible.ps1
npx prettier --check docs/product/WINALYZE_PRODUCT_BIBLE.md docs/product/source-traceability.md
git diff --check
git status --short
```

Also rerun the builder's structural audit and confirm the latest render output contains no visual defect. Expected: verifier pass, Prettier pass, no whitespace errors, only the user's pre-existing untracked files outside the Product Bible scope, and all Product Bible changes committed.

- [ ] **Step 7: Complete the traceability audit and final commit**

For each of the ten success criteria in the design specification, add evidence and a `PASS` result to `Final audit record`. Commit any final source/ledger/builder/DOCX adjustments with `docs: finalize WinAlyze Product Bible`.

- [ ] **Step 8: Deliver only the requested artifacts**

Return standalone links to the canonical Markdown and final DOCX. Mention the snapshot date, verification scope, and any explicitly recorded evidence limitations. Do not link internal PNGs, PDF, builder QA reports, or temporary files unless the user asks.

---

## Plan Self-Review Checklist

- Spec coverage: Tasks 1–10 gather and write all 61 chapters; Tasks 11–13 prove coverage, safety, parity, and visual quality.
- File responsibility: ledger, canonical source, verifier, builder, final document, and temporary QA outputs have distinct roles.
- Type/interface consistency: evidence IDs flow from Task 1 through drafting; builder `Block` interfaces and verifier paths remain unchanged across later tasks.
- Scope: although the Product Bible spans multiple application subsystems, the deliverable is one coherent documentation product with a shared ledger and build pipeline; splitting it into independent implementation plans would break cross-feature navigation and version traceability.
- User-owned work: `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` remain unstaged throughout.
