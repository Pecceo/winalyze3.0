---
name: leagues-predictions-quality
description: Refactor WinAlyze leagues predictions bundles involving typed market registries, `match|referee|team|player` scope semantics, quality-first line selection, runtime-vs-offline prediction table boundaries, and focused prediction docs or tests. Use when tasks touch `src/modules/leagues/predictions`, prediction scripts, migrations, or `docs/predictions-optimization.md`.
---

# Leagues Predictions Quality

Use this skill together with `$audit-bundle-executor` when the active bundle targets `leagues/predictions`.

## Workflow

1. Read the active bundle, `docs/predictions-optimization.md`, and the affected predictions tests before editing.
2. Map four axes before changing code: registry source of truth, market scope semantics, line-selection thresholds, and runtime-vs-offline table usage.
3. Centralize market semantics in one typed registry. Keep naming and labels as a reference layer, not the only runtime decision source.
4. Keep `referee` scope only for referee-driven stats. Move totals or non-referee markets to `match` when the data semantics require it.
5. Bias line selection toward non-trivial, role-aware, diversified picks. Resolve selector floors, target bands, and shortlist logic in one coherent pass.
6. Remove aggressive runtime backfill triggers from hooks or first-mount flows. Keep bulk or historical backfill in scripts and ops paths unless the bundle explicitly widens scope.
7. Preserve supported prediction tables until there is repo-side evidence that they are unused. Prefer classification and documentation over destructive cleanup in early passes.

## Validation

- Run only the predictions typecheck and targeted tests listed by the active bundle.
- Update `docs/predictions-optimization.md` when market semantics, selector rules, or runtime boundaries change.
- Update `docs/codex/plan.md` and `docs/codex/status.md` when the bundle requires them.

## Rules

- Avoid broad UI redesign outside copy, ordering, and labeling explicitly allowed by the bundle.
- Avoid deleting prediction tables, migrations, or support flows unless the bundle explicitly authorizes that scope.
- Document pre-existing unrelated test failures instead of masking them.
