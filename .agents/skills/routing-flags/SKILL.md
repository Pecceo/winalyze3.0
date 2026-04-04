---
name: routing-flags
description: Enforce runtime feature flags and thin-route correctness without broad navigation rewrites.
---

# Use when

The active findings involve:

- feature-flagged tabs/routes
- thin routes using dummy params
- direct-route correctness issues
- route wrappers missing minimal resolving logic

# Rules

- Apply flags both at route/tab registration and at runtime fallback boundaries when needed.
- Prefer shared resolver helpers over duplicated thin-route fetch logic.
- Do not redesign the navigation stack unless explicitly required.
