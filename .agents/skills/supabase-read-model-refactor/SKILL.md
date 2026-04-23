---
name: supabase-read-model-refactor
description: Implement WinAlyze bundles that move frontend Supabase/TanStack Query data assembly into Postgres SQL read models: RPCs, views, materialized views, RLS/grants, migrations, TypeScript adapters, and focused tests. Use when a bundle references docs/codex/sql-refactor-candidates.md, touches supabase/migrations, or replaces client-side query merging, Promise.all fetch orchestration, ranking, grouping, aggregation, or payload-heavy Supabase reads with database-side contracts.
---

# Supabase Read Model Refactor

Use this skill together with `$audit-bundle-executor` when the active bundle is one of the SQL read-model candidates. If the bundle touches `src/modules/leagues/predictions`, also use `$leagues-predictions-quality`.

## Workflow

1. Read the active bundle and `docs/codex/sql-refactor-candidates.md` before editing.
2. Confirm the current frontend data path: query keys, hooks, Supabase services, adapters, Zod schemas, tests, and UI states.
3. Measure why SQL is justified: current query count, payload shape, row counts, Promise/chunk orchestration, repeated filters, ranking, grouping, or aggregation.
4. Verify the database contract before writing SQL: table names, columns, generated types, existing functions, grants, RLS policies, indexes, and expected anon/authenticated/service-role access.
5. Pick the narrowest SQL shape:
   - RPC for parameterized read models.
   - View for stable projections.
   - Materialized view only with a clear refresh and invalidation story.
   - Query builder when the benefit is cosmetic or the payload is small.
6. Create additive migrations only. Do not rewrite or delete old migrations during feature work.
7. Keep SQL output factual. Do not put i18n strings, presentation copy, UI colors, badge labels, or screen-specific prose in SQL.
8. Preserve a TypeScript adapter boundary. Validate RPC/view output, normalize nulls, and expose the same domain contract the UI expects.
9. Replace one consumer at a time and keep the behavioral surface small.
10. Add focused tests for the adapter, parity with the old behavior, empty states, partial/missing data, and explicit error contracts.

## SQL Rules

- Prefer `create or replace function` for RPC updates and include explicit grants when the function is app-facing.
- Set `search_path` intentionally for security-definer functions.
- Treat `security definer` as a privilege boundary: use it only when needed and document why.
- Whitelist dynamic metric/category fields in SQL instead of interpolating client strings.
- Return sample counts and data-completeness flags when aggregating.
- Use `EXPLAIN ANALYZE` or equivalent DB-side inspection for expensive queries before claiming a performance win.
- Do not introduce broad public-read policies casually. RLS/grants must match the existing app access model.

## TypeScript Rules

- Keep TanStack Query keys stable unless the bundle explicitly changes cache semantics.
- Keep localization, copy generation, icons, visual sorting preferences, and final UI decoration in TypeScript.
- Avoid fail-soft fallbacks that hide RPC/schema errors. Return explicit success, empty, and error states.
- Preserve abort/signal behavior where the existing service supports it.
- Update generated Supabase types only if the bundle scope includes that step.

## Validation

- Run the smallest targeted tests for the touched module and adapter.
- Run typecheck or module-level checks named by the active bundle.
- Compare old and new outputs on representative fixtures/players/teams/leagues when possible.
- Record any pre-existing unrelated failures instead of widening the refactor.

## Stop Conditions

- Stop and report if schema, RLS, or real data contradicts the bundle assumptions.
- Stop if the SQL version does not reduce query count, payload, consistency risk, or meaningful maintenance burden.
- Stop if the bundle starts merging unrelated modules that can be handled in separate threads.
