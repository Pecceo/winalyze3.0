---
name: auth-compliance
description: Remediate auth/legal/compliance findings without inventing legal text or backend capabilities.
---

# Use when

The active findings involve:

- legal screen reachability
- auth guard exceptions for public legal routes
- account deletion flow
- signup consent wiring

# Rules

- Do not invent final legal content.
- You may create structure, routing, placeholders for owner-provided copy, version labels, and explicit TODOs.
- Public legal routes must remain reachable before login if required by the bundle.
- Any delete-account flow must require explicit confirmation and follow existing auth/provider patterns.
