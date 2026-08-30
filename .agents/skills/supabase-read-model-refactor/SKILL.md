---
name: supabase-read-model-refactor
description: Evaluate or implement moving proven client-side multi-query assembly, merging, grouping, ranking, or aggregation into a WinAlyze SQL read model. Excludes generic migrations, ACL-only work, writes, and deploys.
---

# Supabase Read Model Refactor

Use only when database-side assembly may materially improve a read path. Touching Supabase, a migration, or a query builder is not sufficient.

## Decision gate

Inspect the current consumer, query keys, service calls, adapters, schemas, tests, and database contracts. Establish evidence for at least one concrete benefit: fewer round trips, smaller payload, consistent snapshot semantics, reusable grouping/ranking/aggregation, or lower client assembly complexity.

Keep the current query builder when the data is already a small single read, the transformation is presentation-only, or the SQL version offers no demonstrated advantage. Stop before implementation if representative data or measurements contradict the proposed benefit.

## SQL and TypeScript boundary

Choose the narrowest read model supported by current schema and access rules:

- parameterized RPC for request-shaped assembly;
- view for a stable reusable projection;
- materialized view only with an explicit refresh, staleness, ownership, and rollback story.

Verify current tables, columns, functions, indexes, grants, RLS, generated types, and caller roles before writing SQL. Follow the migration policy documented by the current `supabase/README.md`; never rewrite applied history.

Keep SQL factual: identifiers, measures, ranks, groups, aggregates, and data-completeness facts. Keep localization, prose, icons, visual preferences, and screen decoration in TypeScript. Preserve a typed adapter boundary that validates database output, normalizes nullability, and exposes the domain contract expected by the UI.

Treat app-facing functions as security boundaries. Use explicit grants, intentional `search_path`, whitelisted dynamic fields, and `security definer` only when current access requirements justify it.

## Implementation and validation

1. Capture the old contract and representative outputs before replacing it.
2. Add the smallest read-model migration and typed adapter; replace one consumer at a time.
3. Test adapter validation, parity, empty and partial data, explicit errors, and caller-role access where applicable.
4. Run the smallest current module checks plus database validation named by the task or bundle.
5. Use representative `EXPLAIN (ANALYZE, BUFFERS)` or equivalent evidence before claiming a performance improvement; distinguish unavailable hosted evidence from local validation.

## Exclusions and stop conditions

Do not use this skill for generic migrations, RLS/ACL-only hardening, simple query-builder cleanup, write transactions, unrelated schema work, or remote deployment. Those tasks need their own procedure even if they touch the same files.

Stop when schema or access evidence is missing, parity cannot be established, the read model expands across unrelated modules, refresh semantics are undefined, or production/deployment access would be required without explicit authorization. Do not migrate, deploy, or mutate hosted Supabase state implicitly.
