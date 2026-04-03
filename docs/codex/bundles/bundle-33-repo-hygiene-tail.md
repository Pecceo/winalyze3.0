# BUNDLE-33 Repo Hygiene Tail

## Findings

- AUD-0003
- AUD-0006
- AUD-0007

## Goal

Finish the repo-hygiene tail by classifying or removing stray root/local artifacts and by keeping temporary local files out of git moving forward.

## Allowed files

- `DATABASE AGGIORNATO AL 26.12.25.txt`
- `InternalBytecode.js`
- `supabase/.temp/cli-latest`
- `.copilot/todo_list.json`
- `.gitignore`
- root/docs files only if directly required to preserve useful notes
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- feature/runtime code under `app/**` or `src/**`
- Android/iOS config
- CI workflows
- rewriting unrelated repo policy docs

## Expected outcomes

1. Each cited artifact has a clear keep/remove decision instead of staying as unclassified repo noise.
2. Local temporary files such as `supabase/.temp/**` are untracked and ignored when appropriate.
3. Local process files such as `.copilot/todo_list.json` no longer live in shared git history unless they are intentionally converted into a documented team artifact.
4. Any useful historical content extracted from root artifacts is relocated deliberately before removal.

## Non-goals

- broad root-folder reorganization
- deleting useful owner material without preserving it somewhere intentional
- touching runtime code

## Validation

- inspect git-tracked status of the cited hygiene artifacts
- verify ignore rules cover the temporary/local-only paths that should stay out of git
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the cited repo-hygiene artifacts are either intentionally preserved in the right place or removed from the tracked runtime repo surface.
