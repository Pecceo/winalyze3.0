---
name: shared-core-observability
description: Harden WinAlyze shared core bundles involving query persistence readiness, observable persistence failures, real analytics locale or session context, shared app-lib cleanup, and focused shared-layer tests. Use when tasks touch `src/core/**`, `src/app-lib/**`, or shared docs tied to persistence, analytics, or shared runtime hygiene.
---

# Shared Core Observability

Use this skill when the active bundle targets shared runtime infrastructure instead of product modules.

## Workflow

1. Read the active bundle and inspect the real runtime sources for persistence lifecycle, locale, and session context before editing.
2. Treat silent failure as a bug. Prefer explicit ready, warning, and fallback states over swallowed exceptions or permanent disabled paths.
3. Source analytics locale and session metadata from real runtime helpers first. Keep placeholder defaults only as controlled fallback behavior.
4. Remove or relocate only the dead shared artifacts cited by the bundle. Keep cleanup narrow instead of turning it into a broad dead-code sweep.
5. Add or update focused tests that prove readiness timing, warning paths, fallback behavior, and dead-export cleanup.

## Validation

- Run the smallest lint and test commands named by the active bundle.
- Record any unrelated pre-existing failures in `docs/codex/status.md`.

## Rules

- Do not redesign the analytics schema or the query client architecture beyond the cited issue.
- Do not touch product modules unless the bundle explicitly allows a direct helper dependency.
- Prefer observable non-crashing diagnostics over silent failure or speculative recovery.
