# BUNDLE-20 Auth Deploy Readiness

## Findings

- deploy-readiness review still requires a publishable-key migration, RLS audit, remote Supabase auth configuration review, and production email delivery setup
- the auth release surface needs a final repo-side and dashboard-side pass before publication

## Goal

Prepare the auth stack for deployment by auditing the repo surface, the remote Supabase auth configuration, the database RLS posture, and the production email delivery setup.

## Allowed files

- `src/core/auth/**/*`
- `src/core/config/**/*`
- `src/core/supabase/**/*`
- `src/modules/auth/**/*`
- `supabase/**/*`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- unrelated feature work outside auth and deploy readiness
- pricing or subscription implementation
- broad product copy rewrites outside auth email templates and scoped legal/auth messaging

## Expected outcomes

1. The client runtime uses the intended Supabase publishable key.
2. The repo and remote database RLS posture are reviewed with a concrete remediation plan.
3. Supabase auth email templates are upgraded from the current defaults.
4. Production SMTP setup is defined for `no-reply@winalyze.it`.
5. The remaining auth deploy blockers are documented with concrete next actions.

## Non-goals

- shipping unrelated post-launch auth features
- broad database redesign beyond scoped RLS and auth readiness

## Validation

- verify the client runtime key configuration is consistent
- verify the auth repo surface and remote configuration gaps are documented
- verify RLS audit findings and next actions are captured
- verify SMTP prerequisites are explicit for the chosen sender domain

## Completion rule

This bundle is complete only when auth deploy readiness has a concrete, validated action list for repo, dashboard, RLS, and email delivery.
