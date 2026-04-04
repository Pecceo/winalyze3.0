---
name: repo-hygiene-curator
description: Classify, relocate, ignore, or remove WinAlyze repo-noise artifacts such as markdown route dumps, blueprint notes in runtime namespaces, duplicate noop tests, root local files, and temp outputs. Use when bundles cite `app/**`, `src/**`, root artifacts, or `.gitignore` hygiene without allowing product-runtime changes.
---

# Repo Hygiene Curator

Use this skill when the active bundle is mostly about artifact classification, relocation, or cleanup instead of feature behavior.

## Workflow

1. Inventory each cited artifact and classify it as runtime source, useful documentation, local-only process file, temporary output, duplicate or noop test, or dead artifact.
2. Preserve useful notes by relocating them into an intentional docs location before deletion. Keep runtime namespaces free of markdown dumps and blueprint files.
3. Delete duplicate or noop tests when a real behavioral suite already exists. Keep the real source of truth and avoid test-count theater.
4. Update `.gitignore` when the bundle identifies local-only or temporary artifacts that should stay out of git.
5. Make keep or remove decisions explicit in `docs/codex/status.md` when the bundle asks for repo hygiene classification.

## Validation

- Confirm every cited artifact is either intentionally preserved in the right place or removed from the tracked surface.
- Re-run the smallest focused checks relevant to the touched files.

## Rules

- Do not perform broad repo reorganization.
- Do not remove owner material without first preserving useful content somewhere deliberate.
- Do not touch runtime behavior unless the bundle explicitly allows the file and the hygiene fix needs it.
