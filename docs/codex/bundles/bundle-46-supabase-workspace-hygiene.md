# BUNDLE-46 Supabase Workspace Hygiene

## Findings

- `supabase/config.toml` is still missing even though the repo tracks Supabase migrations and edge functions
- `supabase/README.md` documents local CLI flows such as `supabase db reset` / `supabase db push`, but the workspace does not currently ship the base config needed for a reproducible local setup
- `supabase/functions/clerk-*` directories still remain as Clerk-era stubs even though the active auth path is Supabase-only

## Goal

Make the local Supabase workspace intentional and reproducible for maintainers, while removing stale Clerk-era function remnants from the active Supabase surface.

## Allowed files

- `supabase/config.toml`
- `supabase/README.md`
- `supabase/functions/clerk-*`
- `.gitignore`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- changing live remote Supabase dashboard settings
- unrelated SQL schema changes
- modifying active Supabase runtime functions outside what the workspace cleanup requires

## Expected outcomes

1. The repo includes the supported local Supabase workspace config or an equally explicit supported alternative.
2. The local README matches the actual supported workflow for this repository.
3. Clerk-era function stubs are removed or intentionally archived away from the active Supabase workspace.
4. A new maintainer can understand the supported local Supabase path without reverse-engineering historical leftovers.

## Non-goals

- broad database redesign
- auth feature changes
- regenerating schema/types unless directly required by the workspace contract cleanup

## Validation

- inspect the presence/content of `supabase/config.toml`
- inspect the remaining `supabase/functions` surface for Clerk remnants
- verify the documented local workflow matches the files actually tracked in `supabase/`

## Completion rule

This bundle is complete only when the repo’s tracked Supabase workspace clearly reflects the current supported local workflow and no stale Clerk-era function scaffolding remains on the active surface.
