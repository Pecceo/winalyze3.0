# APP-10 execution index

## Normative source

The direct source of truth for this work is the user-approved, untracked package in the untouched primary checkout at `C:\winalyze\provvisoria\app10\`:

- `00_LEGGIMI_PRIMA.md` for package scope and authority.
- `Documenti/APP-10_Decisioni_APPROVATE.md` for D-01–D-10.
- `Documenti/APP-10_Matrice_Test_e_Gate.md` for G1–G3, T01–T16, and the documented completion gates.
- `Documenti/APP-10_Evidenze_e_Dipendenze.md` for audit findings and dependencies.

The package is deliberately absent from this clean worktree; do not copy it into or edit it from this worktree. Read the source files at the path above. Those documents remain the sole functional specification and must not be changed by this work. This index only locates the approved material, records the executable file perimeter below, and makes the user's latest instruction explicit: implement APP-10 and complete technical verification; the user participates in final aesthetic refinement.

## Allowed files

- `src/modules/leagues/standings/**`
- `app/league/[id]/(tabs)/standings.tsx`
- `src/types/supabase.ts` only for narrowly scoped, necessary type alignment; no unrelated generated churn.
- Targeted tests under `src/modules/leagues/standings/**/__tests__/**` and its route test when touched behavior requires it.
- `src/modules/leagues/teams/hooks/useTeamsDirectory.ts` and `src/modules/leagues/teams/__tests__/useTeamsDirectory.spec.ts` only for the nullable-points compatibility correction documented below.
- This execution index.

## Exclusions and gates

- Do not edit `C:\winalyze\provvisoria\app10\**` or copy its untracked/user-owned files into this worktree.
- Keep APP-08, APP-09, shared scroll/navigation interfaces, other modules, and global design tokens unchanged, except for the exact Teams compatibility correction documented below. If an indispensable change outside the amended file list is found, document the evidence and stop for a scope decision.
- Use the current Supabase schema read-only. No SQL/schema/RLS/data mutation, provider writer/scheduler change, workflow change, release, deploy, OTA, TestFlight distribution, commit, push, PR, merge, or publication in this execution bundle.
- Implement required functional UI, including D-08 horizontal scrolling and fixed position/team columns. Use the approved mockup for structure. Leave aesthetic restyling (including gradients, glow, shadows, and decorative artwork) and final visual approval to the user.
- Never copy illustrative mockup data. Keep provider, verified official, statistical rank, and UI sort distinct; preserve NULL, errors, empty, and insufficient states.
- Gate derived availability per `league_id + season_id + stage_id + group_id + view`. Validate whole team membership before ranking, and validate Home/Away separately, including eligible fixtures, W/D/L, GF/GA and special statuses. Unsupported scope returns unavailable/insufficient, never a fabricated zero or a guessed rule.
- Reuse current shared interfaces. If APP-08/09 regression or a required cross-module change becomes necessary, stop and review scope before editing outside this bundle.

## Validation and completion

- Run targeted standings tests and `npm run module:verify -- leagues-standings`; record exact commands and actual results.
- Assess T01–T16 from the normative matrix against available evidence. Mark each PASS, FAIL, NOT RUN, or NOT VERIFIABLE; synthetic data does not prove remote/provider behavior.
- Verify pagination and full-set ranking, context-switch/cache races, view-specific calculation gates, locale coverage, table interactions/accessibility, and no APP-08/09 regression.
- Complete this execution bundle when the applicable functional outcomes and executable validations pass, all T01–T16 statuses are honestly recorded, and visual aesthetic review is explicitly returned to the user. A failed required validation or unresolved blocking sporting-data rule means it is not complete.
- Work only in the isolated APP-10 worktree; preserve the main checkout and its existing dirty work. GitHub closeout and release gates remain separate.

## Execution evidence — 2026-11-20

### Implemented

- APP-10 query/data handling, context checks, General/Home/Away/Form views, ranking, sort/reset, error and empty states, table scrolling, identified Form details, zone legend and six locales are implemented within the allowlist. The only shared type change is the narrow APP-10 alignment in `src/types/supabase.ts`.
- Form comes from identified fixtures in the selected stage. `standings.last_updated` is only a plausibility check; it does not prove when SportMonks supplied the results. In current read-only samples, Form matches in Serie A, Brazil, La Liga, Liga MX Apertura, Argentina Clausura A/B and MLS East/West. It differs for 2 teams in Argentina Apertura A and 4 in Apertura B. The runtime gates Form as insufficient when the fixture sequence and provider string disagree; General, Home and Away remain independently available when their own checks pass.
- Home/Away totals reconcile to provider standings in the six Argentina/MLS contexts and the sampled Serie A, Brazil, La Liga and Liga MX Apertura contexts. This is snapshot evidence, not a guarantee for every season or future update. `fixtures.stage_id` exists in the current schema; there is no structured `fixtures.group_id`.
- D-05 displays a zone only in General when that row has both a standing-rule ID and a recognized type. The legend contains only displayed rules; missing and unknown codes remain unclassified and are explained. Current queried associations include Serie A and La Liga UEFA/relegation rules; Brazil Libertadores/Sudamericana rules; Argentina phase groups; MLS conferences; and Liga MX Apertura playoff rules. The Liga MX playoff stages have fixtures but no standings, so no ranking is generated. These are provider classifications, not independent certification of official or mathematically secured qualification.
- A targeted SELECT for Italy Serie A 2026/27 found type 182 only at positions 18–20 (Monza, Venezia, Udinese), each with its own rule ID in the same stage; no position-17 anomaly was present in this snapshot.
- D-06 shows no adjustment because no correction/penalty table or covered source is available to APP-10. This does not mean that no penalties exist. The reviewer considers this conservative behavior acceptable with the coverage limit kept explicit; no database/API change was made.

### Local validation

- `npm run module:verify -- leagues-standings` — **PASS**, exit 0; latest run: 13 suites, 66 tests. The module runner includes lint and typecheck. Coverage report: statements 84.95%, branches 69.19%, functions 87.65%, lines 88.47%; no module threshold is asserted.
- `npx jest --config jest.config.cjs --runInBand --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, exit 0; 1 suite, 2 tests.
- Targeted tests cover 501-row fixture pagination, stage/group/view cache-key scope, stage switching, Form sequence mismatch and view isolation, identified Form details, sorting/reset, rule labels and accessibility text, unknown/missing rules, legend behavior, and no synthetic ranking when a stage has no standings. The added sort check confirms that a row’s provider rule stays with its team when the order changes. Synthetic tests do not certify every live provider response or device gesture.
- `npx prettier --write` on the added/changed sort test — **PASS**. `git diff --check` — **PASS** (no whitespace errors).

### T01–T16 assessment

| Test | Status | Evidence / remaining limit |
| ---- | ------ | --------------------------- |
| T01 | NOT VERIFIABLE | Current Serie A sample has 20 provider rows, contiguous positions and queried rules; no complete on-device check or broader season history. |
| T02 | NOT VERIFIABLE | Current La Liga sample was checked; the historical provider-vs-legacy comparison was not completed. |
| T03 | NOT VERIFIABLE | Four Argentina phase/group contexts and their rows were checked. Apertura A/B Form mismatches are safely gated. Device group switching and all live interactions remain open. |
| T04 | NOT VERIFIABLE | MLS East/West data and sampled Home/Away totals were checked; conference/inter-conference rules and device switching were not fully exercised. |
| T05 | NOT VERIFIABLE | Liga MX Apertura rows and playoff stages without standings were checked. No synthetic standings are produced. Other multi-phase competition behavior was not fully exercised. |
| T06 | NOT VERIFIABLE | Sampled ordinary FT totals reconcile; special-status handling has local tests. Full live competition fixture coverage and device behavior remain open. |
| T07 | NOT VERIFIABLE | Live Form comparisons and the insufficient-data gate were checked. Fixture-detail behavior was partly seen on the earlier AVD run; not all contexts and device interactions were retested on the current source. |
| T08 | PASS | Provider and statistical ranking, tie ranks, sort/reset, and row-to-rule association after sorting have local test coverage; sample provider positions are complete. |
| T09 | PASS | D-05 logic and automatic tests cover recognized, missing and unknown rule codes, context-derived legend, accessibility wording and suppression in derived views. Reviewer accepted the live rule/position evidence. |
| T10 | NOT VERIFIABLE | Adjustments are suppressed because this app has no verified correction source or coverage. No claim is made that penalties are absent; full adjustment display cannot be certified from current data. |
| T11 | PASS | Local tests cover separate loading/error/empty/insufficient states and retry behavior. |
| T12 | NOT VERIFIABLE | Pagination, cache scoping and stage-switch tests pass. Rapid live group changes with a request in flight were not tested end-to-end. |
| T13 | NOT VERIFIABLE | Component tests cover fixed rank/team columns and horizontal metric panes. Current iPhone gestures, larger text, VoiceOver and visual approval are pending. |
| T14 | NOT VERIFIABLE | An earlier partial AVD check observed Serie A 2026/27, four views, Form details and vertical scrolling. Sort/reset action, horizontal gestures, fixed-column behavior, group switching, insufficient Form and TalkBack remain open. Latest Maestro launch failed before exercising the screen. |
| T15 | PASS | No APP-08/09 or shared navigation code was changed. The route suite and team-row navigation test pass. A full cross-module device regression was not run. |
| T16 | NOT RUN | CI and release/device approval were not run. The user’s iPhone visual review and any later OTA are separate gates. No commit, PR or release was made. |

### State and open gates

- **Local implementation and automated verification: COMPLETE.** No required local test is failing, and the reviewer found no demonstrated code blocker. This is not a claim that every T01–T16 live/device criterion passed.
- **APP-10 overall audit: PARTIALLY VERIFIED.** T01–T07, T10 and T12–T14 retain the exact limits above. The earlier Android observation is partial. A new Maestro flow could not start the installed app. A later attempt to load the current worktree into the emulator hit an Expo development-server connection error before app code ran; this was an environment failure, not evidence of an APP-10 defect. The separate 8081 Metro process belongs to the dirty primary checkout and was not used. The emulator was left at the Expo development launcher; no app data was cleared or written.
- Reviewer ChatGPT reviewed the D-05 associations and the latest test evidence. It approved D-05 for the verified provider rules, accepted the 18–20 Serie A range, the sort association test and the no-synthetic-ranking test, and accepted the conservative D-06 behavior with limited coverage. It kept partial Android QA, CI and iPhone visual review distinct from local implementation closure.
- **Returned to the user:** final visual/aesthetic review on iPhone. The approved mockup remains the reference. Production OTA is not part of this worktree execution bundle.
- The first isolated worktree (`codex/app10-standings`, based on `f2ddc73475f838ca96f88f9665e7447887a78587`) remains preserved after being found 19 commits behind `origin/master`. This worktree is based on the then-current `origin/master` `4d1a6d3b2b7856671309c980c53d150c504c322d`; its working tree contains only the APP-10 allowlist changes plus this execution index. No commit or remote publication was made.
- Primary checkout `C:\winalyze` was not modified. Its pre-existing dirty files and untracked material remain; it was not reset, cleaned, stashed or synchronized.

### Scope amendment — 2026-11-21

- At the user's explicit request, the scope is amended only to allow a local commit of the APP-10 allowlist and one EAS Update for `ios` on the `production` channel/environment, so the user can begin visual QA on iPhone. The required local commit is part of preparing that OTA; no push, PR, merge, Android update, Supabase/database change, or TestFlight action is authorized by this amendment.
- The `production` channel is shared by compatible iOS installations; the OTA is not private to the user's phone. The user's installed build itself cannot be inspected from this environment, so receipt/installation must be confirmed on the iPhone.
- The last known production iOS update before this amendment is group `30477f20-9735-44e2-af56-894b4600f254`, runtime `1.0.3`, published 2026-11-18. The latest finished production iOS build inspected on 2026-11-21 is build `e6ce4e38-a53d-403b-bbd7-ff23a47e14e4`, version/runtime `1.0.3` (build 34). These establish the current production target and rollback source; they do not prove the version installed on the user's device.
- Rollback, if needed, is by republishing the previous iOS update group above to `production` using `eas update:republish --group 30477f20-9735-44e2-af56-894b4600f254 --destination-channel production --platform ios --message "Rollback APP-10 visual QA"`. This command was checked with `eas update:republish --help`; it has not been run. Rollback is not instantaneous on devices that already fetched the OTA.
- Publication proceeds only after a successful production-environment iOS export from the isolated APP-10 worktree and confirmation that its source commit contains only the allowlist. Publication ID, URL, result and source SHA are to be recorded after the command.

### OTA result — 2026-11-21

- The isolated iOS export with the EAS `production` environment completed successfully. The `eas update` export also completed and uploaded one iOS application bundle; there were no new assets to upload.
- `eas update --channel production --platform ios --environment production --message "APP-10 Standings - iOS visual QA" --non-interactive` — **PASS**, exit 0. EAS confirmed branch `production`, runtime `1.0.3`, platform `ios`, update group `a44c5fce-c207-4233-a180-0d731291f581`, iOS update `01a1fd1b-d09e-7ba5-a64f-0e1de22cae37`, source commit `c04c24266e5ab93152542d01a9c7eace619436b7`; manifest URL: `https://u.expo.dev/update/01a1fd1b-d09e-7ba5-a64f-0e1de22cae37`.
- Read-only `eas update:view a44c5fce-c207-4233-a180-0d731291f581 --json` confirmed the update ID, group, branch, platform, runtime, message, manifest URL and source commit after publication.
- The update is published and available to compatible iOS clients on the shared production channel. Installation/receipt on the user's iPhone, visual acceptance, runtime behavior and rollback have not been verified. No Android update, DB change, push, PR or merge was performed.

### Visual refinement scope — 2026-11-21

- The user has now authorized a visual correction pass against the approved APP-10 mockup. The first priorities are one vertical scroll for the whole page, one horizontal statistics gesture shared by the table (pending successful iPhone review), tighter widths, visible qualification/relegation markers with a softer Champions League color, and removal of the three named explanatory UI phrases. The mockup file in `C:\winalyze\provvisoria\app10\Evidenze_Visive\Mockup_APP-10_APPROVATO_Generale.png` is read-only; do not alter or copy it.
- The user clarified the intended fallback: first try one page-level vertical scroll while retaining horizontal statistic access as shown in the mockup; if that remains confusing on iPhone, replace it with a no-horizontal-scroll compact table. Final visual approval remains with the user.
- Keep changes within the APP-10 module and this index. Do not change shared navigation, theme tokens, database, Android distribution, or GitHub remotes. The user previously authorized Production OTA for this visual review; any new OTA is iOS-only, but still reaches all compatible iOS clients on the shared channel.

### Visual refinement validation checkpoint — 2026-11-21

- Implemented one page-level vertical scroll, one shared horizontal statistics scroll, fixed team/rank identity, responsive compact columns, shared header/row heights scaled to the device font size, more visible qualification bars, softer UCL color, and removal of the three requested explanatory UI strings. Changing view or context remounts only the table, so the page-level vertical scroll remains mounted.
- Added a synthetic 50-row render check and assertions that the fixed/metrics headers and the first/last identity/metrics rows use equal heights.
- `npm run module:verify -- leagues-standings` — **PASS**, exit 0; 13 suites, 68 tests, module lint/typecheck included.
- `npx jest --config jest.config.cjs --runInBand --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, exit 0; 1 suite, 2 tests.
- `git diff --check` — **PASS**, no whitespace errors. The three removed strings remain only in negative UI tests.
- Read-only `eas channel:view production --json` — **PASS**; production is active and still points to the previous APP-10 QA update group `a44c5fce-c207-4233-a180-0d731291f581`, runtime `1.0.3`, iOS. No newer production update was present at this checkpoint.
- Reviewer follow-up after the shared row/header sizing: **no additional pre-OTA blocker**. The reviewer accepts the architecture for iPhone QA and explicitly leaves touch gestures, large-font/VoiceOver behavior, real scroll performance, and visual approval for the iPhone check. The synthetic 50-row test proves rendering and alignment constraints, not device performance.
- The user asked to correct the screen before continuing visual QA and had already explicitly authorized Production OTA for that iPhone review. This follow-up OTA remains limited to `ios` / `production`; it can reach every compatible iOS client on the shared channel. Before publication, repeat the clean local commit, production export, runtime/configuration and native-file preflight, then verify the published update metadata. No DB, Android, TestFlight, push, PR, or merge action is included.
- **Still open:** actual iPhone receipt; vertical/horizontal gesture behavior; content clipping at large font sizes and VoiceOver; real-device scroll fluidity; final comparison/approval against the mockup. These are user-device visual QA items, not claims of completion.

### Follow-up iPhone visual QA OTA — 2026-11-21

- Local commit `5432fdf920d579764623a933836b81d1b3a15b27` contains the 16 scoped APP-10/index files and has no native/config/dependency changes.
- `eas env:exec production "npx expo export --platform ios --output-dir C:/Users/rikip/wa10-export-5432fdf9" --non-interactive` — **PASS**, exit 0; iOS bundle exported with production EAS environment. EAS showed only terminal color warnings.
- `eas update --channel production --platform ios --environment production --message "APP-10 Standings - page and table scroll visual QA" --non-interactive` — **PASS**, exit 0; one iOS bundle uploaded, no new assets.
- Published group `d64b8b05-7f68-43b6-9e84-ca386332abbd`; iOS update `01a1fe27-94a6-772b-be2c-190957a14721`; branch/channel `production`; runtime `1.0.3`; source commit `5432fdf920d579764623a933836b81d1b3a15b27`; manifest `https://u.expo.dev/update/01a1fe27-94a6-772b-be2c-190957a14721`.
- Read-only `eas update:view` and `eas channel:view production` confirmed the group, update ID, branch, platform, runtime, source commit, and that this group is the latest production update. Compatible iOS clients share this channel; receipt/installation on the user's phone is not confirmed here.
- No Android update, database change, push, PR, or merge was performed. The main checkout was not used. The audit remains open for iPhone interaction/accessibility and visual approval.

### UI follow-up — 2026-11-22 (review pending)

- Read-only production Supabase snapshot: the six distinct non-null `group_name` values are `Championship Group`, `Eastern Conference`, `Group A`, `Group B`, `Relegation Group`, and `Western Conference`. UI labels now localize the group/conference distinction across all six supported locales.
- Read-only rule check: `standing_rule_type_id=147` is named `Promotion` in `public.type`, with linked rows in 2. Bundesliga, Championship, La Liga 2, Ligue 2, and Serie B. ID `284` is named `AFC Champions League` with rows in J1 League and Pro League. Kept those current DB meanings; no remote writes. All 24 currently used non-null IDs have explicit, distinct palette entries; UEFA Champions/Europa/Conference colors are blue/orange/green.
- UI follow-up: localized stage/group filters without generic provider prefixes; simple/full stat toggle; full-word localized sort menu including default standings order; reset to default if a hidden full-only stat was selected before switching to Simple; translated context names; provider rank-1 “Capolista” badge only in General; team names may wrap to three lines; horizontal-scroll helper removed.
- `npm run module:verify -- leagues-standings` — **PASS**, 15 suites / 94 tests; includes module lint/typecheck.
- `npx jest --config jest.config.cjs --runInBand --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, 2 tests.
- `git diff --check` — **PASS**.
- Reviewer follow-up for this UI pass is pending. iPhone receipt, gestures, large-font/VoiceOver clipping, fluidity, and final mockup comparison remain **NOT VERIFIED** pending the user's visual QA.

### Reviewer gate correction — 2026-11-22

- Applied reviewer feedback: rule 147 is labeled as promotion places/zones, not as an achieved promotion; current production `public.type` confirms ID 111385 is named `UEFA Conference League`.
- Default-sort menu label distinguishes General (`Ordine classifica`) from Home/Away/Form (`Ordine predefinito`); the hook restores position order for General/Home/Away and form-points descending for Form. Unknown future group strings are shown as received.
- `npm run module:verify -- leagues-standings` — **PASS**, 15 suites / 95 tests (includes module lint and typecheck).
- Route test — **PASS**, 2 tests. `git diff --check` — **PASS**.
- The reviewer has been asked to confirm these corrections; response pending. Production channel preflight confirms the existing latest OTA is still group `d64b8b05-7f68-43b6-9e84-ca386332abbd`, runtime `1.0.3`, iOS. No new upload yet.

### Reviewer final functional gate — 2026-11-22

- Reviewer confirms no remaining functional blocker and approves moving to the EAS preflight. Its opinion is theoretical, based on the evidence shared; it did not inspect or test the repository.
- Reviewer specifically checked the `position` semantics described from `useStandingsViews`: Home/Away rank independently using view statistics; Form ranks only with a comparable sample; insufficient Form returns no synthetic ranking. Existing tests cover these behaviors.
- Publication remains conditional on a clean identified source commit, successful production iOS export, compatible runtime `1.0.3`, correct production channel/branch, scoped files only, and recorded previous OTA for rollback.

### iOS production OTA — 2026-11-22

- Source commit: `a7d4f2249f9af0d12401b25eba1782d69680ced9`; only the 17 scoped APP-10 files were published. The source worktree was clean before EAS export/update.
- Production iOS export — **PASS**, exit 0. The iOS Hermes bundle (13 MB in the export report) and 93 assets were generated; no dependency or native changes were included.
- `eas update --channel production --platform ios --environment production --message "APP-10 Standings - visual QA refinements" --non-interactive` — **PASS**.
- Published group `b0658478-bad8-48cc-9f0d-3a3c453f4e06`; iOS update `01a202dd-3837-73c0-bad1-22568c28ca09`; branch/channel `production`; runtime `1.0.3`; source commit `a7d4f2249f9af0d12401b25eba1782d69680ced9`.
- Read-only `eas update:view <group> --json` confirmed the update ID, group, platform, runtime, message, and source commit. Read-only `eas channel:view production --json` confirmed this is the latest update on the production branch.
- Previous compatible iOS OTA retained as a rollback reference: group `d64b8b05-7f68-43b6-9e84-ca386332abbd`, update `01a1fe27-94a6-772b-be2c-190957a14721`. Rollback procedure itself is not tested.
- The production channel is shared and can reach all compatible iOS clients. No Android update, database write, push, PR, merge, or deploy was performed.
- **Still NOT VERIFIED:** receipt/installation on the user's iPhone, the final rendered appearance versus mockup, swipe and scroll behavior, long team names on-device, large font sizes, VoiceOver, and actual scroll fluidity. These remain the user's joint visual QA gate.
- Reviewer was sent the verified metadata; final post-publication reply is pending.

### Reviewer post-publication confirmation — 2026-11-22

- Reviewer checked the reported `eas update:view` and `eas channel:view` values and confirms the publication gate is closed with no metadata issue. The reviewer did not query Expo independently.
- Reviewer final status: **OTA PUBLISHED; iPhone QA OPEN; GitHub integration OPEN**. Keep source commit `a7d4f2249f9af0d12401b25eba1782d69680ced9` for later reconciliation with `origin/master`; no GitHub action was requested or performed here.
- Additional data limitations retained from the audit: Form is not certified for Argentina Apertura A/B; penalty handling coverage (D-06) is not attested. These do not block this visual QA OTA but must not be reported as verified.
- Device checks still open: OTA receipt, single vertical scroll, horizontal statistics swipe, row alignment, long team-name legibility, filter/sort/simple-full interactions, colors/mockup, large text, VoiceOver, and fluidity. Rollback reference is preserved; the rollback procedure is not tested.

### Follow-up UI pass — 2026-11-29

- Per the user's latest visual review: reduced shared row height to 52 dp at the normal font scale while increasing it with the device font scale; removed the visible first-place label and statistical-rank notes; set Simple as the initial statistics mode.
- Form now presents only verified recent results, up to five, with no points/sample columns and no horizontal scroll container. Missing results are not filled with placeholder indicators. The button's accessibility label uses translated result names; the detail sheet includes translated Home/Away venue.
- The fixture and provider-consistency gates are unchanged. Read-only production samples previously showed mixed outcomes: some contexts pass the data checks, while others fail snapshot freshness or provider sequence/totals. Therefore data quality alone does not explain Form being unavailable in every context on the user's device; phone/runtime behavior remains unverified and should not be “fixed” by relaxing validation.
- `npm run module:verify -- leagues-standings` — **PASS**, exit 0; 15 suites / 98 tests, including module lint and typecheck.
- `npx jest --config jest.config.cjs --runInBand --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, exit 0; 1 suite / 2 tests.
- `git diff --check` — **PASS**. Reviewer confirms the local gate and approves proceeding to the production iOS preflight based on the reported evidence; it did not inspect the repository or rerun tests.
- Read-only `eas channel:view production --json` — **PASS**; active `production` channel points to the previously published iOS group `b0658478-bad8-48cc-9f0d-3a3c453f4e06`, update `01a202dd-3837-73c0-bad1-22568c28ca09`, runtime `1.0.3`. That update remains the rollback reference. No new OTA has been published for this pass.
- Automated checks confirm equal identity/metrics row heights, shorter rows at the test viewport's font scale, five-result display, no Form horizontal scroll, and Form detail tap routing. They do not prove visual fit, clipping, gesture behavior, VoiceOver on a device, or iPhone receipt. These remain open for the user's joint iPhone review.

### iOS production QA OTA — 2026-11-29

- Source commit `a8f09975ec57ee5152f4de97f86e45f75f22f779` was clean before the export and OTA. Only the six APP-10 source/test/index paths were included; no native, configuration, dependency, or backend changes.
- `npx eas update --channel production --platform ios --environment production --message "APP-10 standings - compact rows and form" --non-interactive` — **PASS**, exit 0; one iOS bundle uploaded, no new assets.
- Published update group `a94c5f26-284d-4ec6-bd2c-21d2687e6bab`; iOS update `01a226cb-1464-7bdf-82df-7786c38e23cd`; branch/channel `production`; runtime `1.0.3`; source commit `a8f09975ec57ee5152f4de97f86e45f75f22f779`; manifest `https://u.expo.dev/update/01a226cb-1464-7bdf-82df-7786c38e23cd`.
- Read-only `eas update:view <group> --json` and `eas channel:view production --json` independently confirm the update ID, group, iOS platform, production branch, runtime, source commit, and that it is the active channel's latest update.
- Previous iOS production group `b0658478-bad8-48cc-9f0d-3a3c453f4e06` remains the rollback reference; rollback has not been tested. Production is shared across compatible iOS clients.
- **Still NOT VERIFIED:** receipt/installation on the user's iPhone; real row wrapping and clipping, larger text, VoiceOver, touch behavior, scroll behavior, and fluidity. These remain the next joint iPhone QA gate; this OTA does not complete the whole APP-10 audit.

### Form follow-up — 2026-11-29

- User reported Forma unavailable in live Serie A and Premier League smoke checks and requested no Form sort control plus General/Home/Away form subviews.
- Read-only production query for Italian Serie A 2026/27 and Premier League 2026/27: 20 teams per context; all 20 teams have five fixture-derived results; zero provider-form mismatches and zero empty provider forms; aggregate totals match; no special finals, undated fixtures, or missing scores. Earliest standings snapshot was 2026-11-28 00:42 UTC, earlier than the latest FT at 17:30 UTC / 19:45 UTC. The former global timestamp gate therefore rejected otherwise matching sequences.
- Changed Form availability to avoid treating an older standings snapshot as an automatic veto. Fixture identities, selected stage, distinct IDs, final status, participants, scores, valid/ordered dates, opponent labels, special-final handling, and fixture-count coverage remain checked. When a snapshot is later than the team's latest fixture, a total mismatch remains blocking; provider form is compared only when totals are coherent. The timestamp is a plausibility signal, not proof of provider ingestion.
- Added General/Home/Away subviews for Form. Home and Away filter the full fixture sequence by venue before taking the latest five. Statistical positions are assigned only when every team has five results; otherwise all Form positions are blank and provider order is retained. Removed the Form sort control and its empty action row. Added translated labels in all six module locales.
- `npm run module:verify -- leagues-standings` — **PASS**, exit 0; 15 suites / 104 tests, including lint and typecheck.
- `npx jest --config jest.config.cjs --runInBand --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, exit 0; 1 suite / 2 tests.
- `git diff --check` — **PASS**. Reviewer confirmed the stale-snapshot and current-snapshot/mismatched-totals cases and approved the local gate based on the reported evidence; it did not inspect the Windows worktree or run tests itself.
- Current production iOS channel before this follow-up: update group `a94c5f26-284d-4ec6-bd2c-21d2687e6bab`, update `01a226cb-1464-7bdf-82df-7786c38e23cd`, runtime `1.0.3`, source commit `a8f09975ec57ee5152f4de97f86e45f75f22f779`. This is the rollback reference for the new update; rollback has not been run.
- Local commit `fd9c6e091506e5ded72c551c082e0f8a313d5327` contains only the 14 listed APP-10/index paths. The source worktree was clean before export and publication. No native/configuration/dependency, Supabase, Android, GitHub remote or other module changes were included.
- `npx eas env:exec production "npx expo export --platform ios --output-dir C:/Users/rikip/wa10-export-app10-fd9c6e0" --non-interactive` — **PASS**, exit 0; iOS bundle exported with production EAS variables.
- `npx eas update --channel production --platform ios --environment production --message "APP-10 Standings - Form views" --non-interactive` — **PASS**, exit 0. Published group `9fff92ea-85cd-4932-9733-0bdf21599eee`; iOS update `01a226f2-96a9-7304-8569-b971f8c3d5dc`; branch/channel `production`; runtime `1.0.3`; source commit `fd9c6e091506e5ded72c551c082e0f8a313d5327`; manifest `https://u.expo.dev/update/01a226f2-96a9-7304-8569-b971f8c3d5dc`.
- Read-only `eas update:view` and `eas channel:view production` confirmed matching group, update ID, iOS platform, production branch, runtime, message and commit, and that this group is the active channel's latest update. The channel serves every compatible iOS client. No Android update, database write, push, PR or merge was performed.
- **Still NOT VERIFIED:** receipt on the user's iPhone; rendering and interaction for all three Form subviews; short samples; larger text; VoiceOver; touch/scroll behavior; and final visual approval. OTA publication does not complete these device checks or the whole APP-10 audit.

### Standings UI refinement and iOS production QA — 2026-11-30

- In Simple mode, the five core statistic columns now share the available table width and render without a horizontal scroll view in General, Home, and Away. Full mode retains horizontal scrolling.
- Sort options show one active selection, its direction, and an accessible translated direction in all six locales. The hook separately tracks default order and an explicit column choice, including explicit Position ascending; reset and view changes return to the default.
- Form scope pills have a smaller 28 dp visual height inside 44 dp touch targets. Recent-match details now use a content-sized bottom sheet, capped at 78% height, with an internal scroll view, safe-area padding, explicit close action, result colors, opponent, venue/date, and a visible Home–Away score label.
- `npm run module:verify -- leagues-standings` — **PASS**, exit 0; 15 suites / 110 tests, including lint and typecheck.
- `npx jest --config jest.config.cjs --runInBand --silent --runTestsByPath src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx src/modules/leagues/standings/__tests__/StandingsScreen.states.spec.tsx src/modules/leagues/standings/__tests__/StandingsScreen.error.spec.tsx src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts` — **PASS**, 4 suites / 35 tests.
- `npx jest --config jest.config.cjs --runInBand --silent --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, 1 suite / 2 tests. `npx prettier --write` on the changed source, tests, and locale JSON files — **PASS**. `git diff --check` — **PASS**.
- Reviewer approved the local gate and found no blocking issue before preflight. The reviewer has not inspected the diff or device rendering directly.
- Local source commit `a84c004a19d307b87a7d526133d92adf2c776f1a` contains 13 APP-10 files only; worktree was clean before export and publication. No native, dependency, configuration, database, Android, or GitHub changes were included.
- `npx eas env:exec production "npx expo export --platform ios --output-dir C:/Users/rikip/wa10-export-app10-a84c004" --non-interactive` — **PASS**, exit 0.
- `npx eas update --channel production --platform ios --environment production --message "APP-10 standings - simple table and form details" --non-interactive` — **PASS**, exit 0. Published group `5fb1584a-0d93-41f6-9431-fbe0229e133c`; iOS update `01a22dbb-c66c-78c4-8e1d-98c97dfd9030`; branch/channel `production`; runtime `1.0.3`; source commit `a84c004a19d307b87a7d526133d92adf2c776f1a`.
- Read-only `eas update:view 5fb1584a-0d93-41f6-9431-fbe0229e133c --json` and `eas channel:view production --json` confirm the update ID, group, platform, runtime, branch, message, source commit, and that this is the latest active Production update. The prior group `9fff92ea-85cd-4932-9733-0bdf21599eee` remains the rollback reference; rollback has not been tested.
- Reviewer confirmed the reported metadata and method, and closed the publication gate based on those outputs. It did not query EAS independently. iPhone QA and GitHub integration remain open.
- **Still NOT VERIFIED:** OTA receipt on the user's iPhone; the rendered sheet and simple table on-device; narrow-device and large-font clipping; VoiceOver focus; scrolling and dismissal gestures; and final visual approval. No push, PR, merge, Android update, or Supabase mutation was performed.

### UI follow-up OTA — 2026-11-30

- Applied the user's latest iPhone feedback: selected General/Home/Away scope pills stay transparent with green border/text; Simple/Complete and Sort use matching compact pills; all rank numbers use the same weight; recent-match details show the selected team's and opponents' logos with neutral shield fallback both for missing URLs and image-load failures; month abbreviations follow the app locale; the “Ultime 5 · Punteggio Casa–Trasferta” heading is removed.
- Simple and Complete share the widths for G/V/N/P/Pt and the same team area. Simple remains static with no horizontal scrolling; Complete keeps the horizontal statistics scroller. Numeric cells and headers fit one line; tests cover 288/343/398 dp, fontScale 1/1.5, 3-digit values and signed negative goal difference. Actual native font legibility still requires iPhone review.
- First `npm run module:verify -- leagues-standings` attempt failed on a TypeScript inference error in a new test tuple (`string | undefined`). The test was typed explicitly and the rerun passed: **15 suites / 128 tests**, exit 0, including module lint/typecheck.
- `npx jest --config jest.config.cjs --runInBand --silent --runTestsByPath 'app/league/[id]/(tabs)/__tests__/standings.route.test.tsx'` — **PASS**, 1 suite / 2 tests.
- `git diff --check` — **PASS**. Prettier on the 15 changed files — **PASS**. A broader `npx prettier --check src/modules/leagues/standings` reported 20 unchanged existing files with formatting differences; no unrelated files were reformatted.
- Reviewer assessed the reported tests, layout mapping, source perimeter and export. It approved proceeding to one iOS Production OTA, while keeping device legibility and receipt open. The review was theoretical and did not inspect the worktree or query EAS independently.
- Local source commit `4ccb1b3664b12198642567e0edb3d88c1bf4586d` contains only the 15 APP-10 source/test files. Worktree was clean before export and publication; no native, app/EAS config, dependency, database, Android, or other module files changed.
- `npx eas env:exec production "npx expo export --platform ios --output-dir C:/Users/rikip/wa10-export-app10-ui-20261130" --non-interactive` — **PASS**, exit 0. iOS bundle: 5,460 modules, 93 assets, 13 MB Hermes bundle; terminal color warnings only.
- `npx eas update --channel production --platform ios --environment production --message "APP-10 standings - UI refinements" --non-interactive` — **PASS**, exit 0; one iOS bundle uploaded, no new assets. Published group `5529265e-3cb3-4ce6-b1da-d2e383262603`; iOS update `01a22e05-982d-7875-8b88-f2c59151d0da`; branch/channel `production`; runtime `1.0.3`; source commit `4ccb1b3664b12198642567e0edb3d88c1bf4586d`.
- Read-only `npx eas update:view 5529265e-3cb3-4ce6-b1da-d2e383262603 --json` and `npx eas channel:view production --json` — **PASS** after correcting a local JSON-output parser assumption; update ID, group, platform, runtime, message, source SHA and active production channel all match. EAS reports `dirty=false`.
- The previous Production iOS group `5fb1584a-0d93-41f6-9431-fbe0229e133c` (update `01a22dbb-c66c-78c4-8e1d-98c97dfd9030`) is the rollback reference; rollback has not been tested. Production is shared with compatible iOS clients.
- Reviewer confirmed the reported publication metadata and closed the OTA gate based on those outputs; it did not inspect EAS independently.
- The reviewer was also sent the new execution-index entry for a scope/status check. Three follow-up reads over about 30 seconds returned no newer reply; its preceding post-publication review had already confirmed the reported metadata and that device/audit gates remain open.
- **Still NOT VERIFIED:** receipt on the user's iPhone; visual comparison and final approval; numeric readability with larger system text; logo availability/rendering; panel sizing; scrolling/gestures; and VoiceOver. Historical APP-10 test/data limits remain as documented. No GitHub push, PR, CI, or merge was performed; GitHub integration remains open.

### Scope amendment — global typecheck compatibility (2026-12-01)

- The first PR CI run passed lint but failed global typecheck at `src/modules/leagues/teams/hooks/useTeamsDirectory.ts:71`: the APP-10 `StandingSchema.points` now correctly has type `number | null`, while the Teams hook's local map incorrectly required `number`. The clean `origin/master` baseline typecheck passes; the APP-10 candidate fails. The affected UI row type already permits `null`.
- The user authorized the minimum cross-module compatibility change after this gate failed. The amended allowlist is limited to `src/modules/leagues/teams/hooks/useTeamsDirectory.ts` and its targeted test `src/modules/leagues/teams/__tests__/useTeamsDirectory.spec.ts`.
- Preserve `null` through the map; do not coerce it to zero or use a cast. The regression test covers a missing points value, while the existing test continues to cover numeric values. The Teams UI displays points only when they are numeric; no map calculation or sort assumes points are present.
- After the correction: `npm run typecheck` — **PASS**; `node ./node_modules/eslint/bin/eslint.js "app/**/*.{ts,tsx,js,jsx}" "src/**/*.{ts,tsx,js,jsx}"` — **PASS** (the local `npm run lint --silent` wrapper instead emitted an output JSON parse error); `npm run module:verify -- leagues-teams` — **PASS**, 6 suites / 25 tests; `npm run module:verify -- leagues-standings` — **PASS**, 15 suites / 128 tests; targeted `useTeamsDirectory` test — **PASS**, 5 tests; standings route — **PASS**, 2 tests; Prettier on the two changed TypeScript files and `git diff --check` — **PASS**.
- The first PR CI run `46701114067` failed global typecheck and skipped full unit tests and Deno check. It is not a passing gate. A fresh complete CI run on the corrected PR head is required before merge.

### CI correction — shared image component — 2026-12-01

- Root CI run `46705203185` passed lint and typecheck, but one test in `test:ci` failed: `imageBoundary.guard.test.ts` found `src/modules/leagues/standings/screens/StandingsScreen.tsx` importing `Image` directly from `expo-image`. Deno was skipped because the test step failed. The same guard passed 4/4 on the clean base; the APP-10 branch failed only this assertion.
- Replaced that screen's import with `@/shared/components/SafeImage`. Rendering props, `onError`, and the neutral Shield fallback remain unchanged. The existing screen test covers both missing logos and image-load failures. No shared guard, host allowlist, or image policy changed.
- Reviewer approved this minimal change and requires the guard, logo fallback test, lint, typecheck, full unit tests, and Deno check to pass on the final PR head before merge.
- GitHub closeout is separately authorized by the user's explicit 2026-12-01 request; this supersedes the earlier bundle-level prohibition on commit, push, PR, and merge for this closeout only. The dirty primary checkout remains protected; `provvisoria/` remains excluded and untouched.
- Validation and final status are pending this correction's checks and the final PR CI run.