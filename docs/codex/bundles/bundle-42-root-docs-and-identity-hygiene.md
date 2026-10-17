# BUNDLE-42 Root Docs And Identity Hygiene

## Findings

- `README.md` is still `260384` bytes / `4486` lines and begins with Expo starter boilerplate instead of the current project identity
- the root README still contains repository tree dumps for `.tmp`, Jest cache artifacts, `coverage`, and `docs/TODO`
- `package.json` still uses the legacy placeholder package name from the initial starter
- the legacy `compare-teams` naming is now mostly gone from runtime code, but residual docs/comments still advertise the old name and muddy the public repo surface

## Goal

Turn the root documentation and identity surface into an intentional WinAlyze entrypoint: curated README, correct package metadata, and no lingering legacy naming in the active docs/comments we still rely on.

## Allowed files

- `README.md`
- `package.json`
- `app/match/comparison.tsx`
- `docs/ADR/**/*`
- `docs/SUMMARY/**/*`
- `docs/Refactor.md`
- `docs/Critical_points.md`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- feature/runtime behavior changes unrelated to naming or documentation
- broad module restructures
- removing historical docs that still carry useful architectural context without relocating that context

## Expected outcomes

1. `README.md` becomes a curated root guide instead of a mixed dump of boilerplate and generated tree output.
2. `package.json` uses the real package name for the project.
3. Legacy `compare-teams` wording is removed or intentionally archived from the active repo surface.
4. Root/project-facing docs describe the current product and tooling surface rather than the starter template or outdated naming.

## Non-goals

- changing actual duels/compare runtime behavior
- rewriting every historical document in the repo
- marketing copy redesign beyond what is needed to remove confusion

## Validation

- inspect `README.md` size/content and confirm cache/tree dump material is gone
- inspect `package.json` and confirm the placeholder name is replaced
- search the active root/docs/code surface for the residual `compare-teams` references that this bundle owns

## Completion rule

This bundle is complete only when the root identity surface reads like a maintained WinAlyze repository rather than a starter app with appended dumps and legacy names.
