# BUNDLE-28 Core Observability And App-Lib Hygiene

## Findings

- AUD-0026
- AUD-0027
- AUD-0028

## Goal

Harden the shared core layer so cache persistence failures are observable, analytics context reflects real runtime metadata, and dead app-lib artifacts stop adding architectural noise.

## Allowed files

- `src/core/queryClient.ts`
- `src/core/analytics/context.ts`
- `src/core/i18n/**/*` only if directly required for locale sourcing
- auth/session helpers only if directly required to source a real session identifier
- `src/app-lib/hooks/useAsyncState.ts`
- `src/app-lib/hooks/index.ts`
- `src/app-lib/type_name.md`
- directly related tests under `src/core/**/__tests__` or `src/app-lib/**/__tests__`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- homepage/leagues/match/player/team/referee product modules
- broad analytics schema redesign
- query persistence redesign outside the init/error-observability problem
- unrelated app-lib cleanup beyond the cited findings

## Expected outcomes

1. Query persistence init marks readiness only after real success, not before.
2. Persistence failures are no longer silently swallowed; they are observable through warnings/logging or equivalent non-crashing diagnostics.
3. Common analytics context derives locale/session metadata from real runtime sources where available.
4. Placeholder analytics defaults remain only as controlled fallbacks, not as the primary runtime path.
5. Unused app-lib artifacts cited by the audit are removed or relocated out of runtime-facing shared paths.

## Non-goals

- redesigning all analytics events
- changing business logic in consumers that do not need touching
- broad dead-code sweeps across the entire repo

## Validation

- verify cache persistence no longer enters a silent permanent-disabled state after transient init failure
- verify analytics context returns real locale/session metadata in the supported runtime path
- verify cited app-lib artifacts are no longer left as dead exports/docs in runtime namespaces
- run the smallest focused lint/tests possible
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the shared core layer is more observable and deterministic on persistence/analytics paths and the cited app-lib dead-code artifacts are actually resolved repo-side.
