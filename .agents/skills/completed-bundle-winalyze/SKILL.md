---
name: completed-bundle-winalyze
description: Finalize a completed WinAlyze bundle by appending dated journal entries to `docs/codex/status.md` and `docs/codex/plan.md` without rewriting history, then commit and push the scoped changes to GitHub. Use when a bundle implementation and its validations are already complete and Codex must record the outcome, next actions, and repository sync.
---

# Purpose

Finalize one completed WinAlyze bundle after implementation and validation are already done.

# Required inputs

- active bundle file in `docs/codex/bundles/*.md`
- `docs/codex/status.md`
- `docs/codex/plan.md`
- current git branch with the completed bundle changes

# Workflow

1. Read the active bundle file and confirm the bundle id, title, scope, and validation requirements.
2. Read the latest entries in `docs/codex/status.md` and `docs/codex/plan.md` before writing anything.
3. Confirm the bundle work is actually complete and validated.
4. Append one new dated entry to `docs/codex/status.md`.
5. Append one new dated entry to `docs/codex/plan.md`.
6. Review `git diff` and `git status --short` to isolate the intended bundle scope.
7. Stage only the bundle files, documentation updates, and directly related code changes.
8. Commit with a message that includes the bundle id.
9. Push the current branch to `origin`. Use `--set-upstream` only when the branch has no upstream yet.
10. Return the final summary with the docs updated, commit result, branch name, and push result.

# Documentation journal rules

- Treat `docs/codex/status.md` and `docs/codex/plan.md` as append-only journals.
- If a journal file has no title yet, add `# Codex Status` or `# Codex Plan` once before appending the first dated entry.
- Preserve the full historical record. Never replace, collapse, or rewrite older dated sections just to make the file shorter or cleaner.
- Date every new entry with the local repo date in `YYYY-MM-DD` format.
- Append new entries at the end so the file reads like a running project book over time.
- Create a new entry even when the same bundle already appears earlier. Record the new completion or follow-up as another dated section instead of mutating the old one.
- Keep the editorial style stable across all bundles. Do not invent a new writing style, new labels, or a new section shape for each entry.
- Reuse the same heading pattern, bullet labels, bullet order, tense, and level of detail for every bundle unless an exceptional extra note is strictly required.
- Treat the templates in this skill as the canonical format. Add extra bullets only after the standard bullets, never instead of them.
- Edit an existing dated section only in narrow cases:
  - fix broken Markdown or obvious formatting damage in the entry created during the current uncommitted session
  - correct a clearly wrong factual statement when the user explicitly asks for that correction
  - add a missing top-level document title if the file is otherwise empty or malformed
- Never delete prior bullets, prior validations, or prior bundle notes unless the user explicitly asks for a historical correction.

# Documentation writing rules

- Use concise, factual, release-notes-style prose.
- Write outcome bullets in the past or present perfect only when describing completed work. Do not switch between narrative, diary, marketing, or speculative tones.
- Keep one idea per bullet.
- Keep terminology stable across entries. Reuse `Status`, `Findings closed in bundle scope`, `Key changes`, `Validation`, `Residual follow-ups`, `Outcome`, `Open follow-ups`, `Next recommended step`, and `Scope notes` exactly as written here.
- Use backticks for bundle ids, audit ids, commands, file paths, script names, env vars, and other repo literals.
- Use `none` as the explicit value when a canonical field has no remaining items.
- Do not add introductions, conclusions, motivational text, or conversational filler inside the journal entries.
- If an exceptional bundle needs extra context, keep the standard template first and append the extra bullet after the canonical bullets.

# Status entry contract

Append a section using exactly this structure and bullet order:

```md
## 2026-04-04 - BUNDLE-XX Bundle Title

- Status: completed
- Findings closed in bundle scope: `AUD-XXXX`, `AUD-YYYY`.
- Key changes: concise summary of the implemented outcome.
- Validation:
  - Ran `command`
  - Verified `result`
- Residual follow-ups: `none` or a precise scoped note.
```

Include only facts confirmed by the current bundle work.

# Plan entry contract

Append a section using exactly this structure and bullet order:

```md
## 2026-04-04 - BUNDLE-XX Post-Completion Plan

- Bundle: `BUNDLE-XX Bundle Title`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` or the exact remaining actions
- Next recommended step: next bundle, blocker, or waiting state
- Scope notes: handoff details, deferred items, or explicit out-of-scope notes
```

Use `plan.md` as a historical planning journal, not as a single mutable checklist. Supersede older intent with a newer dated entry instead of rewriting the previous plan.

# Git rules

- Inspect the worktree before staging anything.
- Do not absorb unrelated dirty files into the completion commit.
- If unrelated tracked changes are present, stage only the intended files. If clean isolation is not possible, stop and report the blocker instead of making a mixed commit.
- Use a commit message tied to the bundle, for example `chore(bundle): finalize BUNDLE-27`.
- Push the current branch after the commit succeeds.
- If push fails because of auth, remote, or policy issues, keep the local commit and report the exact blocker.

# Stop conditions

- Stop if the active bundle is unclear.
- Stop if the listed validations were not run or did not pass.
- Stop if the docs cannot be updated without rewriting unrelated history.
- Stop if the commit would include unrelated work that cannot be cleanly separated.
