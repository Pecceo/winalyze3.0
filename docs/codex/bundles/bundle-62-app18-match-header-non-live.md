# Bundle 62 APP 18 Match Header Non Live

## Authorization and outcome

Authorized on 25 October 2026: implement APP-18 except for decision D-04.

Deliver a match-header and minimum-container increment that is semantically safe for pre-match, post-match, and anomalous states. Preserve existing Live transport behavior: do not add subscriptions, polling, cache invalidation, freshness policy, background behavior, or automatic refresh.

## Allowed files

- `app/match/[id]/_layout.tsx`
- `app/match/[id]/(tabs)/_layout.tsx`
- `src/app-lib/match/MatchContext.tsx`
- `src/app-lib/match/MatchHeaderContent.tsx`
- `src/app-lib/match/MatchHeaderStyles.ts`
- `src/app-lib/match/useMatchHeaderModel.ts`
- `src/modules/route-headers/services/readModels.ts`
- `src/modules/route-headers/services/schemas.ts`
- `src/shared/utils/matchStatus.ts`
- `src/shared/navigation/detailRoutes.ts`
- Thin scroll adapters in the existing Match tab route wrappers and the owned Match tab scroll surfaces they invoke
- `src/app-lib/match/MatchTabFrame.tsx` and `src/shared/hooks/useMatchTabScroll.ts`
- `docs/codex/APP18_IMPLEMENTATION_STATUS.md`
- focused tests for the above paths

## Forbidden files and operations

- No Supabase SQL, migrations, RLS, RPC definitions, Edge Functions, n8n, deployment, publishing, branch, commit, or push.
- No implementation of D-04 or a claim that Live is fresh or real time.
- No redesign, data-contract change, or feature implementation of child match modules. Minimal `onScroll` adapters needed to coordinate the APP-18 header are allowed.
- Do not modify unrelated existing APP-02 changes or `provvisoria/`.

## Required behavior

- Classify pre-match, completed, and anomalous statuses without treating zero values as a played score.
- Keep an explicit non-final fallback for live-like statuses while D-04 remains open.
- Resolve the fixture season from `season_id` when available; do not display the league's current season as a fixture-season fact.
- Do not show the home team's current venue as the fixture venue. Omit it until a per-fixture source exists.
- Avoid links when the relevant identity is invalid, preserve current direct-route recovery, and retain no-swipe horizontally scrollable tabs.
- Keep scorer and shootout output conservative when the available data is incomplete.

## Validation and completion

- Add focused unit tests for status semantics, header model fallbacks, and read-model season resolution.
- Run the smallest relevant test command, then the package typecheck/lint command if available and applicable.
- Review the scoped diff and `git status --short`; report unrelated pre-existing changes separately.
- Completion excludes ACs that depend on D-04, per-fixture venue provenance, historical event attribution, and physical-device QA.
