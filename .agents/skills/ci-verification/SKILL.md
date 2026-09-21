---
name: ci-verification
description: Repair WinAlyze verification-harness false greens, workflow drift, command mismatches, reporters, coverage, or runner/config parity. Do not use merely to run normal tests.
---

# CI Verification

Repair the verification harness when it does not faithfully execute or report the repository's intended checks.

## Routing boundary

Use this skill for demonstrated or suspected false-green behavior, workflow drift, package-script or module-runner inconsistency, reporter or coverage failures, and local/CI runner or configuration parity problems.

Do not load it for a normal request such as “run `module:verify`”, for an ordinary test failure in application code, or simply because a change needs routine validation. If an audit bundle is active, `$audit-bundle-executor` owns scope and this skill supplies only the harness-repair procedure.

## Sources of truth

Read the current `package.json`, `scripts/module-runner.js`, affected verification scripts, test/lint/typecheck configuration, and active files under `.github/workflows/`. Resolve intended test taxonomy from current maintained docs and executable configuration; do not preserve or revive a historical runner merely because an old document mentions it.

## Workflow

1. Reproduce the mismatch with the smallest read-only or local command that distinguishes harness failure from an application failure.
2. Trace the exact command chain from workflow to package script, runner, config, reporter, and exit code. Record skipped branches, environment differences, shell assumptions, globs, and artifact paths.
3. Define the intended invariant from current sources: which checks run, on what scope, with which failure semantics and output.
4. Repair the narrowest authoritative layer. Avoid duplicating module registries or commands across workflow and scripts when one current source can drive both.
5. Test both the expected pass path and a safe synthetic or fixture-based failure path when false-green behavior is at issue. A command starting is not proof that it ran the intended checks.
6. Verify exit-code propagation, reporter loading, coverage/artifact production when applicable, and local/CI parity for the repaired path.

## Safety and stop conditions

- Do not weaken a gate, skip failing checks, add `continue-on-error`, force success, or reduce coverage merely to obtain green output.
- Do not rewrite the overall test strategy or add a new framework without explicit scope and current repository evidence.
- Do not dispatch remote workflows, push changes, publish artifacts, or spend external CI capacity without explicit authorization.
- Stop when the intended taxonomy is contradictory, required CI-only context cannot be reproduced, or the fix would require application changes outside the requested harness scope.
