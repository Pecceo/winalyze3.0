---
name: audit-bundle-executor
description: Execute one WinAlyze audit remediation bundle with strict scope, milestone validations, and status updates.
---

# Purpose

Use this skill when the task is to remediate one or more explicitly listed audit findings from the WinAlyze release audit.

# Required inputs

- active bundle file in `docs/codex/bundles/*.md`
- `docs/codex/plan.md`
- `docs/codex/status.md`
- `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`

# Workflow

1. Read the active bundle file.
2. Confirm allowed files, forbidden files, goals, non-goals, and validations.
3. Create a short execution plan with milestones.
4. Implement only the active bundle.
5. Run validations after each milestone.
6. Repair failures before proceeding.
7. Update `docs/codex/status.md`.
8. Return final summary using the repo output contract.

# Rules

- Never expand scope.
- Never mark a finding as fixed without running the listed validation.
- If a required decision is product/legal/compliance-only, stop and document it instead of inventing the answer.
