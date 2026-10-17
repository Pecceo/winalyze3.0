# WinAlyze Agent Router

## Source of truth

- Treat current code, configuration, and an explicitly active bundle as sources of truth. They take precedence over append-only journals, completed bundles, roadmaps, and historical documentation.
- Never infer current work from historical entries.
- If authoritative sources appear to conflict, report the conflict and verify the current source instead of choosing silently.

## Skill routing

- Repository skills live under `.agents/skills/`.
- Load a skill only when its trigger genuinely matches the task.
- Do not route by path alone, preload unrelated skills, or use a skill merely because the task touches a path it mentions.
- Ordinary work may require no repository skill.
- Keep detailed workflows in their skills; do not duplicate them here.

## Graphify

- When the user explicitly invokes `/graphify`, use the installed Graphify skill or instructions before other codebase exploration.
- Otherwise, Graphify is optional: use scoped `query`, `path`, or `explain` only when it materially reduces code exploration. Do not run it mechanically for every codebase question.
- Prefer scoped Graphify results over reading the full graph report.
- Verify important graph-derived conclusions against current source.
- Run `graphify update .` after significant structural changes when refreshing the graph adds value, not after trivial or documentation-only edits.

## Change and validation discipline

- Understand the problem and scope before editing.
- Preserve user changes and unrelated files.
- Prefer small, reviewable changes.
- Do not mask a technical failure as success or an empty result when that changes the observable contract.
- Use commands that exist in the current repository. Start with the smallest validation sufficient to prove the change, then expand with scope and risk.
- Use the `module:*` tooling for modular validation when applicable.
- Never claim PASS, completion, or verification when required validation failed, was skipped, or was unavailable.

## Safety, Git, and completion

- Treat production, Supabase or database mutation, migrations, auth or security, credentials, releases, publishing, deploys, persistent data mutation, and destructive Git operations as high-risk.
- A skill or document does not authorize an external or high-risk action.
- Before remote, destructive, or irreversible actions, verify target and state, use existing safety gates, preserve recovery or rollback when provided, and obtain explicit authorization unless the user already clearly requested the action.
- Never expose secrets.
- Check Git status before and after relevant changes; keep unrelated work out of the diff.
- Do not commit, push, or publish unless explicitly requested or part of a workflow the user explicitly authorized.
- Conclude with what changed, what was validated, and any blocker, risk, or unverified item.
