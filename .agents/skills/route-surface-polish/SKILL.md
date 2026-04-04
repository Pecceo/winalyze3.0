---
name: route-surface-polish
description: Polish WinAlyze release-facing route bundles involving hidden placeholder tabs, blocked or redirected broken routes, explicit deep-link recovery states, lazy-loaded tab data, and removal of legacy route-surface wrappers or compatibility files under `app/**`. Use for homepage, leagues, referee, and standalone match route cleanup.
---

# Route Surface Polish

Use this skill together with `$routing-flags` when the route decision also depends on runtime feature flags.

## Workflow

1. Read the active bundle and identify the release-facing entry points first: tab registration, direct route files, and wrappers reachable without extra navigation.
2. For each cited route, choose one explicit release behavior: keep functional, gate or redirect, or hide from navigation. Do not leave placeholder pages reachable.
3. Replace blank standalone or deep-link fallbacks with explicit recovery, empty, or error UI that helps the user recover missing params or missing context.
4. Gate heavy secondary data queries off the actual active mode instead of preloading them on first mount when the default mode does not need them.
5. Remove dummy compatibility files from `app/**` when they are not real routes or layouts. Keep wrappers only when they add real resolving logic.

## Validation

- Run targeted routing, tab, or focused smoke tests allowed by the bundle.
- Update `docs/codex/status.md` after changing release-facing route behavior.

## Rules

- Do not build a full feature from scratch just to justify keeping a broken route exposed.
- Do not redesign the navigation architecture outside the active bundle.
- Keep the release path centered on what is actually reachable in production behavior.
