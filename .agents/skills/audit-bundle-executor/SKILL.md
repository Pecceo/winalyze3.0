---
name: audit-bundle-executor
description: Execute or finalize one explicitly named WinAlyze audit bundle under its declared scope, validations, and completion rule. Use for bundle lifecycle orchestration, not ordinary unbundled work.
---

# Audit Bundle Executor

Orchestrate one active bundle without replacing its domain instructions or expanding its authorization.

## Inputs and authority

Require an explicit bundle id or path and an explicit mode: `execute` or `finalize`. If either is missing or ambiguous, ask before changing files.

- Treat the active file under `docs/codex/bundles/` as the source of truth for allowed and forbidden files, expected outcomes, non-goals, validation, and completion.
- Use current source, tests, docs, and configuration to verify present behavior. Use the audit only for finding context.
- Treat `docs/codex/status.md` and `docs/codex/plan.md` as historical journals. Never infer the active bundle or current work from old entries.
- Load a specialist skill only when the bundle's actual work matches that skill's trigger. Never map bundle numbers to skills.

The bundle executor owns scope, sequencing, evidence, and completion. A specialist owns only its domain procedure and remains subordinate to the bundle scope.

## Preflight

1. Read the complete active bundle and resolve every path or glob it names against the current repository.
2. Inspect `git status --short` and the relevant diff. Separate pre-existing user changes from bundle work; do not absorb or overwrite them.
3. Confirm that the requested outcome fits the allowed files, violates no forbidden files, and has executable validation and a decidable completion rule.
4. Identify external, production, destructive, commit, or push operations. The bundle's existence does not authorize them.

Stop before implementation if scope conflicts, required paths or preconditions are missing, validation cannot establish the outcome, or additional authorization is required.

## Execute mode

1. Translate the bundle outcomes into the smallest scoped milestones.
2. Inspect the current implementation before editing; do not trust historical status as current state.
3. Implement only files permitted by the active bundle. Apply specialist guidance only where its trigger is satisfied.
4. Run the bundle's listed validation at the relevant milestones. Record exact commands, exit status, and material results.
5. Recheck the scoped diff and completion rule. Do not mark partial, skipped, or failed validation as success.

## Finalize mode

Use finalize mode only after the implementation exists. Read [references/finalization.md](references/finalization.md), then verify the work and evidence against the active bundle before updating any required journal or performing an explicitly requested Git operation.

## Safety and failure handling

- Do not commit or push unless the user explicitly requests that operation. Never deploy, migrate, rotate credentials, or mutate production merely because a bundle mentions it.
- Do not broaden scope to repair unrelated failures. Report them separately with evidence.
- If a validation fails, preserve the honest failing result, diagnose within scope, and stop when repair would exceed scope.
- Return the files changed, validation evidence, residual risks, current `git status --short`, and whether the completion rule was met.
