# APP 18 implementation status

25 October 2026. Local source delivery; no release or production changes.

## Delivered

The nine Match route wrappers identify their own tab. MatchTabFrame supplies an optional scroll bridge to eleven owned vertical scroll surfaces, including separate classic and statistical Compare/Analysis variants. Horizontal lists and modal scroll surfaces are excluded. Screens used outside the Match container retain their existing behavior.

MatchProvider owns in-memory offsets, isolated by tab and scroll surface. The provider is keyed by fixture identity. Focus restores the corresponding header state, inactive tabs cannot overwrite scroll positions, and switching fixtures discards the previous fixture's positions. Native scroll views remain mounted through normal tab navigation. The adapter supplies the saved initial contentOffset when a surface remounts.

The header collapses at 72 points and expands at 16, with hysteresis between these thresholds. Compact mode retains team names, state and a meaningful final score, or kickoff time when a score is unavailable. Safe-area padding remains present.

Earlier changes in the same local delivery resolve season names against the fixture's season and league, omit the unverified current-team venue, classify anomalous states separately, avoid played scores before completion, label shootout counts as recorded attempts, guard invalid team links, and provide an explicit header retry.

## Verification

- Match regression: 160 suites, 948 tests passed. Command: `npx jest --config jest.config.cjs --runInBand src/modules/match src/app-lib/match src/modules/route-headers src/shared/utils/matchStatus.test.ts`.
- Final focused regression after header/retry adjustments: 4 suites, 18 tests passed, including the route layout, compact identity/score/state, independent tab positions, fixture reset, and explicit retry.
- `npm run module:verify -- match-upcoming-compare`: passed; 24 suites / 99 tests, including module lint and typecheck.
- Global TypeScript and scoped ESLint verified separately; final results recorded in the handoff message.

## Completion boundary

The scroll integration and the listed local changes are implemented. This is not a claim that the complete original APP-18 specification is certified.

D-04 remains open. No polling, subscription, automatic refetch, stale policy, or Live freshness claim was added.

Original requirements still needing implementation or external proof include full approved-mockup visual fidelity, unified Partita/Pre-match navigation and phase-transition behavior, point-in-time historical pre-match availability, certified scorer attribution/revocations, independent shootout completeness, per-fixture venue and tie provenance. Existing backend limitations are not repaired by a UI fallback.

Physical-device rendering, short-content scroll clamping, large text, VoiceOver, and iPhone/TestFlight QA have not been executed. Component tests do not establish native scroll geometry or frame performance.

No commit, push, PR, CI workflow, migration or deployment was performed by this delivery. The pre-existing deletion of android/app/src/main/assets/modules.json and the supplied untracked kits/provvisoria remain untouched. The repository advanced externally to merge commit 024fb12c during this work; APP-02 is no longer staged locally.
