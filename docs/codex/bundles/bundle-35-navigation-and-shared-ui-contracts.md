# BUNDLE-35 Navigation And Shared UI Contracts

## Findings

- multiple tab layouts still use `sceneContainerStyle` even though the installed navigation types expose `sceneStyle`
- shared tab label/style helpers are drifting from the current Expo Router and React Navigation option contracts
- `HomeTabBar` still depends on `options.href` even though the descriptor options type no longer exposes that field directly
- `src/shared/list/VirtualList.tsx` still uses `require()` imports, which is blocking lint
- shared UI support files still carry import-order/default-export lint debt in the same cluster

## Goal

Close the navigation and shared-UI contract drift that is currently breaking typecheck and part of lint, while keeping route behavior unchanged.

## Allowed files

- `app/homepage/(tabs)/_layout.tsx`
- `app/league/[id]/(tabs)/_layout.tsx`
- `app/match/[id]/(tabs)/_layout.tsx`
- `app/player/[id]/(tabs)/_layout.tsx`
- `app/team/[id]/(tabs)/_layout.tsx`
- `src/modules/homepage/shared/components/HomeTabBar.tsx`
- `src/modules/homepage/shared/components/TabBar.tsx`
- `src/app-lib/league/LeagueHeader.tsx`
- `src/app-lib/league/LeagueTabFrame.tsx`
- `src/shared/list/VirtualList.tsx`
- `src/core/theme/provider.tsx`
- `src/app-lib/translations.ts`
- existing focused route/tab tests for the touched layouts and tab bars
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- auth runtime flows
- match/team/player business logic outside the tab/layout surface
- unrelated route cleanup already handled by earlier release-surface bundles
- lint-only sweeps outside files needed for this contract cluster

## Expected outcomes

1. The touched tab layouts use the option names supported by the installed navigation packages.
2. Shared tab label/style helpers are typed against the current route-option contracts without invalid style literals.
3. `HomeTabBar` relies on explicit route registration and route order instead of `options.href` drift.
4. `VirtualList` no longer uses `require()` imports and remains behaviorally equivalent.
5. The touched shared/navigation files are type-safe and lint-clean within bundle scope.

## Non-goals

- redesigning the tab UX
- changing which routes are visible or hidden
- adding new navigation features
- broad lint warning cleanup outside the navigation/shared-UI cluster

## Validation

- run `npm run typecheck -- --pretty false`
- run the existing focused route/tab tests that cover the touched homepage/league/match/player/team layouts
- run lint on the touched navigation/shared-UI files
- confirm the cluster no longer contributes to the global typecheck failure set

## Completion rule

This bundle is complete only when the touched navigation/shared-UI files no longer fail typecheck, their bundle-scope lint issues are closed, and the existing focused tab/route tests still pass.
