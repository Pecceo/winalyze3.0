---
name: auth-security-compliance
description: Repair WinAlyze authentication lifecycle, sensitive auth redirects, account deletion, or consent/legal boundaries. Excludes generic routing, RLS-only work, and ordinary release builds.
---

# Auth Security Compliance

Use for session lifecycle, logout, OAuth or email callbacks, PKCE code exchange, password recovery, account deletion, consent, public legal access, and Universal/App Link boundaries that carry authentication state.

## Current sources

Inspect the present implementation before deciding behavior. Relevant sources include `src/core/auth/`, `src/modules/auth/`, `app/auth/`, `app/legal/`, account settings code, `supabase/functions/delete-account/`, `supabase/config.toml`, `app.json`, and their focused tests. Consult only paths that exist in the current checkout.

Do not hard-code a provider, hosted domain, redirect allowlist, URL scheme, or deployment state. Derive them from current code and configuration, and distinguish repository evidence from hosted-provider state that still needs verification.

## Workflow

1. Map the affected lifecycle from entry URL or user action through session transition, navigation, storage cleanup, and recoverable failure.
2. Preserve distinct callback purposes. Validate callback type and required parameters before exchanging a PKCE code or accepting a recovery flow; do not treat every incoming auth URL as interchangeable.
3. For logout, verify both provider/session termination and cleanup of auth-scoped local state using current ownership patterns. Do not claim remote revocation without evidence.
4. For account deletion, preserve explicit confirmation, current re-authentication requirements, authenticated backend ownership, idempotent user feedback, and a safe signed-out result.
5. Keep consent records and legal-route access aligned with current product requirements. Create no legal claims, final policy copy, consent version, or backend capability without an authoritative source.
6. For Universal Links, App Links, and hosted Auth redirects, verify both sides of the boundary: native route ownership and the current hosted redirect configuration. Repository changes alone do not prove hosted configuration.
7. Add focused tests for success, cancellation, missing or malformed callback state, provider error, repeated delivery, and cleanup where relevant.

## Routing boundaries

- Auth callbacks, recovery links, and redirects carrying auth state belong here even when implemented as routes.
- Non-auth direct access, missing route params, feature-gated tabs, placeholders, and recovery UI belong to `$route-contracts`.
- Generic Supabase RLS, grants, or ACL hardening does not belong here unless it directly enforces the auth lifecycle under repair.
- Ordinary signing, packaging, manifest, or release-build work does not belong here unless it changes an auth redirect boundary.

## Safety and stop conditions

- Never expose secrets, weaken callback validation, invent legal approval, or bypass confirmation to make a test pass.
- Do not change hosted Auth settings, deploy functions, migrate a database, or mutate production without explicit authorization and verified target context.
- Stop when required legal text or consent policy is owner-controlled, hosted configuration cannot be verified, the intended callback contract is ambiguous, or safe completion needs out-of-scope backend work.
