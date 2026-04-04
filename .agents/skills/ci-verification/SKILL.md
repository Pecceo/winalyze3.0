---
name: ci-verification
description: Repair CI workflow drift, missing scripts, and reporter misconfiguration while preserving current test strategy.
---

# Use when

The active findings involve:

- GitHub workflow failures
- missing npm scripts
- jest reporter mismatches
- module-runner verification drift

# Rules

- Prefer aligning workflows to the current repo strategy instead of reintroducing legacy scripts.
- Do not reintroduce Detox/E2E.
- Keep CI changes minimal and verifiable.
