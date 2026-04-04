---
name: error-contract
description: Replace fail-soft fallback patterns with explicit success, empty, and error contracts in query-driven modules.
---

# Use when

The active findings involve:

- services returning [] on technical errors
- UI showing empty state on infra failures
- analytics treating technical failures as success
- multi-query orchestration that hides upstream faults

# Rules

- Preserve semantic empty states when genuinely valid.
- Technical failures must not be downgraded to success.
- Prefer a discriminated contract or typed error propagation consistent with the module.
- Update affected screen/hook behavior and targeted tests if the bundle allows them.
