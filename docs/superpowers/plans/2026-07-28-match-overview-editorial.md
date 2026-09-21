# Match Overview Editorial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a first, multilingual `Panoramica` tab to every eligible upcoming match, backed by a deterministic WinAlyze editorial engine and a fail-closed OpenRouter writer.

**Architecture:** Supabase owns eligibility, source assembly, scheduling, persistence, and atomic publication. A pure editorial engine and deterministic director convert validated match data into findings, a supported angle, qualitative bands, an adaptive content tier, and an optional conditional scenario. A private Edge Function optionally asks one allowlisted `:free` OpenRouter model to realize that closed `NarrativePlan` in all six locales, validates the untrusted result, and preserves or publishes a plan-aware deterministic fallback on failure. Expo reads only the latest published localization through one security-invoker RPC and renders prose plus contextual links to the existing evidence tabs.

**Tech Stack:** Expo Router 6, React Native 0.81, TypeScript 5.9, TanStack Query 5, Zod 4, i18next 25, Supabase Postgres/RLS/RPC/Cron/PGMQ/Edge Functions, Deno 2, OpenRouter Chat Completions with strict structured outputs, Jest 29, React Native Testing Library, pgTAP.

## Global Constraints

- Source of truth: `docs/superpowers/specs/2026-07-28-match-overview-editorial-design.md`.
- Supported locales are exactly `it`, `en`, `es`, `fr`, `de`, and `pt`; publication is atomic across the complete set.
- Eligible means routable, non-final, future kickoff, valid home team, and valid away team.
- Preferred length is 80–120 words for limited evidence, 130–180 for normal evidence, and 180–230 for rich evidence; these are not publication minimums, and 250 words is the only rigid total maximum.
- Visible article prose contains no digits outside exact authorized entity names, exact statistical quantities, percentages, odds, exact scores, betting advice, unsupported causes, or deterministic outcome claims.
- Qualitative intensity, frequency, continuity, and direction are allowed only when the deterministic engine authorizes their exact semantic bands.
- WinAlyze alone selects findings, magnitude, continuity, horizon, priority, angle, narrative shape, scenario, evidence, target tab, and forbidden concepts; the model only realizes the closed `NarrativePlan` as prose.
- Evidence-backed interpretation and conditional scenarios are allowed; result probabilities, predicted winners, and inevitable-outcome language are forbidden.
- Human context is admitted only when structured, verified, fresh, and supplied or derivable from approved sources; rumours and unverified coaching or corporate narratives are forbidden.
- The app never invokes OpenRouter, never carries its secret, never waits for inference, and never offers regeneration.
- One routine provider generation is allowed per rolling 24 hours; one additional conditional final snapshot may start no later than 30 minutes before kickoff.
- The writer uses one specifically evaluated model slug ending in `:free`; `openrouter/free`, paid fallback, automatic model switching, and auto-recharge are forbidden.
- A valid published generation is never replaced by an invalid draft or a failed refresh.
- Direct app roles can read published content only and cannot enqueue, insert, update, delete, inspect drafts, or inspect queue messages.
- Ship behind `feature:match_prematch_overview:enabled`, defaulting to `false` until the release gates pass.

## Execution Preconditions

- Work from the branch that contains the completed `Testa a testa` implementation. Before Task 11, verify that `app/match/[id]/(tabs)/headtohead.tsx` exists and that `headtohead` is a valid tab route. If that prerequisite is absent, finish the already-approved head-to-head plan first; do not add a placeholder screen.
- Use an isolated worktree created with `superpowers:using-git-worktrees` when execution begins.
- Keep `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` untouched; they are unrelated user-owned untracked files.
- For local database checks, Docker must be running and `npx supabase start` must succeed.
- Install Deno 2 before the Edge unit-test tasks; on Windows use
  `winget install --id DenoLand.Deno --exact`, reopen the terminal, and verify with
  `deno --version`.
- Live OpenRouter evaluation and deployment require user-provided secrets; unit and integration tests must use fake transports and must not consume provider quota.

## File Map

### Database and operations

- Create `supabase/migrations/20260728210000_match_overview_storage.sql`: generation/localization tables, constraints, RLS, public read RPC, atomic publish RPC, and provider-budget reservation RPC.
- Create `supabase/migrations/20260728211000_match_overview_context_queue.sql`: service-only context RPC, due-job enqueue/read/archive RPCs, PGMQ queue, and cron trigger.
- Create `supabase/tests/database/match_overview_storage.test.sql`: schema, RLS, read contract, publication, and request-budget pgTAP checks.
- Create `supabase/tests/database/match_overview_queue.test.sql`: eligibility, rolling refresh, final cutoff, queue order, and duplicate-delivery pgTAP checks.
- Modify `supabase/README.md`: local worker, secrets, cron, rollout, and recovery commands.

### Edge worker

- Create `supabase/functions/_shared/match-overview/contracts.ts`: shared server contracts and version constants.
- Create `supabase/functions/_shared/match-overview/context.ts`: RPC response validation and normalized context.
- Create `supabase/functions/_shared/match-overview/policy.ts`: versioned thresholds, caps, and prohibited topics.
- Create `supabase/functions/_shared/match-overview/engine.ts`: deterministic finding derivation.
- Create `supabase/functions/_shared/match-overview/director.ts`: deduplication, angle selection, adaptive content tier, and conditional-scenario planning.
- Create `supabase/functions/_shared/match-overview/fingerprint.ts`: canonical serialization and SHA-256 identities.
- Create `supabase/functions/_shared/match-overview/fallback.ts`: deterministic six-locale fallback writer.
- Create `supabase/functions/_shared/match-overview/writer-schema.ts`: strict JSON Schema and runtime output types.
- Create `supabase/functions/_shared/match-overview/style-guide.ts`: versioned multilingual positive and negative guidance.
- Create `supabase/functions/_shared/match-overview/prompt.ts`: constrained system/user message builder.
- Create `supabase/functions/_shared/match-overview/validator.ts`: schema, plan, claim, evidence, entity, locale, hard-length, exact-quantity, qualitative-band, cliché, scenario, and semantic-parity checks.
- Create `supabase/functions/_shared/match-overview/openrouter.ts`: free-only OpenRouter transport.
- Create `supabase/functions/_shared/match-overview/repository.ts`: context, generation, localization, queue, and publish persistence.
- Create `supabase/functions/_shared/match-overview/pipeline.ts`: idempotent job orchestration and failure contract.
- Create `supabase/functions/_shared/match-overview/similarity.ts`: locale-aware corpus similarity and repeated-structure diagnostics.
- Create `supabase/functions/_shared/match-overview/evaluate.ts`: explicit networked corpus evaluator used only before model promotion.
- Create `supabase/functions/_shared/match-overview/__tests__/*.test.ts`: Deno unit and integration tests.
- Create `supabase/functions/_shared/match-overview/__tests__/fixtures/editorial-corpus.ts`: fixed fourteen-scenario corpus spanning every initial angle and evidence tier.
- Create `supabase/functions/generate-match-overviews/index.ts`: authenticated batch handler.
- Create `supabase/functions/generate-match-overviews/deno.json`: shared import map.
- Modify `supabase/config.toml`: local function declaration with JWT verification disabled in favor of the private worker token.

### Expo read surface

- Create `src/modules/match/upcoming/overview/types/index.ts`: mobile-only published article types.
- Create `src/modules/match/upcoming/overview/services/schemas.ts`: strict RPC response parser.
- Create `src/modules/match/upcoming/overview/services/queryKeys.ts`: TanStack Query key.
- Create `src/modules/match/upcoming/overview/services/getMatchOverview.ts`: one public RPC call.
- Create `src/modules/match/upcoming/overview/hooks/useMatchOverview.ts`: query and analytics-facing state.
- Create `src/modules/match/upcoming/overview/components/OverviewArticle.tsx`: article renderer and evidence links.
- Create `src/modules/match/upcoming/overview/components/LoadingState.tsx`: prose skeleton.
- Create `src/modules/match/upcoming/overview/screens/MatchOverviewScreen.tsx`: feature flag and state orchestration.
- Create `src/modules/match/upcoming/overview/i18n/{register.ts,it.json,en.json,es.json,fr.json,de.json,pt.json}`: all static UI copy.
- Create `src/modules/match/upcoming/overview/index.ts`: public module exports.
- Create `src/modules/match/upcoming/overview/__tests__/*.test.tsx`: service, hook, screen, component, i18n, and route behavior.
- Create `app/match/[id]/(tabs)/overview.tsx`: thin canonical tab route.
- Modify `app/match/[id]/(tabs)/_layout.tsx`: approved upcoming tab order.
- Modify `app/match/[id]/index.tsx`: overview-first redirect while the feature is enabled.
- Modify `src/core/flags/index.ts`: overview flag helper.
- Modify `src/core/i18n/index.ts`: six localized tab labels.
- Modify `scripts/module-runner.js`: focused overview verification target.
- Modify `src/types/supabase.ts`: generated database/RPC types after migrations.

---

### Task 1: Persist and Publish Complete Overview Generations

**Files:**

- Create: `supabase/migrations/20260728210000_match_overview_storage.sql`
- Create: `supabase/tests/database/match_overview_storage.test.sql`

**Interfaces:**

- Consumes: `public.fixtures(id)` from the existing schema.
- Produces: `public.match_overview_generations`, `public.match_overview_localizations`, `public.get_match_overview(integer,text)`, `public.publish_match_overview_generation(bigint,text)`, and `public.reserve_match_overview_request(bigint,integer)`.
- `get_match_overview` returns zero or one row with `fixture_id`, `locale`, `content_mode`, `data_snapshot_at`, `headline`, `lead`, `opening_evidence_ids`, `home`, `away`, and `matchup`. Claim IDs, plan identity, angle, and scenario metadata stay private.

- [ ] **Step 1: Write failing pgTAP coverage for storage and public isolation**

Create `supabase/tests/database/match_overview_storage.test.sql` with a transaction-scoped fixture, one complete generation, and these assertions:

```sql
begin;
select no_plan();

select has_table('public', 'match_overview_generations');
select has_table('public', 'match_overview_localizations');
select has_function('public', 'get_match_overview', array['integer', 'text']);
select has_function('public', 'publish_match_overview_generation', array['bigint', 'text']);
select has_function('public', 'reserve_match_overview_request', array['bigint', 'integer']);

select col_is_unique('public', 'match_overview_generations', 'generation_key');
select col_is_pk(
  'public',
  'match_overview_localizations',
  array['generation_id', 'locale']
);
select policies_are(
  'public',
  'match_overview_generations',
  array['match_overview_generations_published_read']
);
select policies_are(
  'public',
  'match_overview_localizations',
  array['match_overview_localizations_published_read']
);

select throws_ok(
  $$ insert into public.match_overview_localizations(
       generation_id, locale, headline, lead, opening_evidence_ids, validation_status
     ) values (1, 'nl', 'x', 'x', '{}', 'valid') $$,
  '23514'
);

select * from finish();
rollback;
```

Append test setup that inserts all six locale rows, then assert:

- publishing with five locales raises `match_overview.locale_set_incomplete`;
- publishing six valid locales succeeds;
- the RPC returns only the requested locale;
- superseded and failed generations are not returned;
- `anon` and `authenticated` cannot mutate either table;
- `anon` and `authenticated` cannot select model, hash, token, latency, budget, or rejection
  diagnostic columns directly;
- a non-null `model_slug` that does not end in `:free` is rejected by the table constraint;
- invalid angle, narrative shape, or content-tier values are rejected;
- claim IDs are stored for audit but absent from `get_match_overview`;
- plan identity, angle, shape, tier, and scenario metadata are absent from direct app-role reads;
- the request reservation succeeds up to the supplied limit and returns `false` after it.

- [ ] **Step 2: Run the database test to confirm the contract is absent**

Run:

```powershell
npx supabase start
npx supabase test db supabase/tests/database/match_overview_storage.test.sql
```

Expected: FAIL because the two tables and three functions do not exist.

- [ ] **Step 3: Create the tables, exact constraints, indexes, and RLS policies**

Implement `20260728210000_match_overview_storage.sql` with these columns and checks:

```sql
create table public.match_overview_generations (
  id bigint generated by default as identity primary key,
  fixture_id integer not null references public.fixtures(id) on delete cascade,
  generation_key text not null unique,
  narrative_plan_id text not null,
  narrative_plan_hash text not null,
  source_hash text not null,
  angle_kind text not null check (
    angle_kind in (
      'divergence', 'convergence', 'recent_reversal', 'home_away_tension',
      'opposed_identities', 'shared_fragility', 'availability_disruption',
      'genuine_uncertainty'
    )
  ),
  narrative_shape text not null check (
    narrative_shape in ('contrast', 'parallel', 'progressive', 'contradiction')
  ),
  content_tier text not null check (content_tier in ('limited', 'normal', 'rich')),
  scenario_id text,
  data_snapshot_at timestamptz not null,
  refresh_kind text not null check (refresh_kind in ('initial', 'routine', 'final')),
  policy_version text not null,
  prompt_version text not null,
  style_version text not null,
  schema_version text not null,
  locale_set_version text not null,
  model_slug text check (model_slug is null or right(model_slug, 5) = ':free'),
  status text not null check (
    status in ('processing', 'validated', 'published', 'failed', 'superseded')
  ),
  content_mode text check (content_mode in ('generated', 'fallback')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  scheduled_at timestamptz not null,
  processing_started_at timestamptz not null default now(),
  provider_request_id text,
  prompt_tokens integer check (prompt_tokens is null or prompt_tokens >= 0),
  completion_tokens integer check (completion_tokens is null or completion_tokens >= 0),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  request_budget_used integer check (
    request_budget_used is null or request_budget_used >= 0
  ),
  request_budget_limit integer check (
    request_budget_limit is null or request_budget_limit > 0
  ),
  validation_summary jsonb not null default '{}'::jsonb,
  rejection_code text,
  created_at timestamptz not null default now(),
  validated_at timestamptz,
  published_at timestamptz,
  check (content_mode is distinct from 'generated' or model_slug is not null)
);

create unique index match_overview_generations_one_published_idx
  on public.match_overview_generations(fixture_id)
  where status = 'published';

create table public.match_overview_localizations (
  generation_id bigint not null
    references public.match_overview_generations(id) on delete cascade,
  locale text not null check (locale in ('it', 'en', 'es', 'fr', 'de', 'pt')),
  headline text not null,
  lead text not null,
  opening_claim_ids text[] not null default '{}',
  opening_evidence_ids text[] not null default '{}',
  home_heading text,
  home_body text,
  home_claim_ids text[] not null default '{}',
  home_evidence_ids text[] not null default '{}',
  home_target_tab text check (
    home_target_tab is null or
    home_target_tab in ('compare', 'analysis', 'headtohead', 'officials', 'duels')
  ),
  away_heading text,
  away_body text,
  away_claim_ids text[] not null default '{}',
  away_evidence_ids text[] not null default '{}',
  away_target_tab text check (
    away_target_tab is null or
    away_target_tab in ('compare', 'analysis', 'headtohead', 'officials', 'duels')
  ),
  matchup_heading text,
  matchup_body text,
  matchup_claim_ids text[] not null default '{}',
  matchup_evidence_ids text[] not null default '{}',
  matchup_target_tab text check (
    matchup_target_tab is null or
    matchup_target_tab in ('compare', 'analysis', 'headtohead', 'officials', 'duels')
  ),
  validation_status text not null check (validation_status in ('valid', 'invalid')),
  primary key (generation_id, locale),
  check ((home_heading is null) = (home_body is null)),
  check ((away_heading is null) = (away_body is null)),
  check ((matchup_heading is null) = (matchup_body is null))
);
```

Enable RLS on both tables. Add SELECT policies for `anon, authenticated` that expose only a
generation whose status is `published`; localization access must use an `exists` subquery against
its published parent. Revoke every table privilege from `anon, authenticated`, then grant SELECT
only on these safe generation columns: `id`, `fixture_id`, `data_snapshot_at`, `status`,
`content_mode`, and `published_at`. Grant SELECT on localization content columns. Do not grant
access to generation keys, plan identity, angle, scenario, hashes, claim IDs, model slug, attempts,
tokens, latency, budget state, validation summary, or rejection codes. This gives the
security-invoker RPC the minimum column privileges it needs without exposing operational diagnostics
to direct Data API queries.

- [ ] **Step 4: Add the public read, atomic publish, and daily-budget functions**

Implement:

```sql
create or replace function public.get_match_overview(
  p_fixture_id integer,
  p_locale text
)
returns table (
  fixture_id integer,
  locale text,
  content_mode text,
  data_snapshot_at timestamptz,
  headline text,
  lead text,
  opening_evidence_ids text[],
  home jsonb,
  away jsonb,
  matchup jsonb
)
language sql
stable
security invoker
set search_path = public
```

Normalize `p_locale` with `lower(split_part(trim(p_locale), '-', 1))`, reject unsupported locales by returning zero rows, join only `status = 'published'`, and order by `published_at desc, id desc limit 1`. Build nullable section objects with the exact keys `heading`, `body`, `evidenceIds`, and `targetTab`.

Implement `publish_match_overview_generation(p_generation_id bigint, p_content_mode text)` as
`security definer`, set `search_path = public, pg_temp`, lock the target row, acquire a
fixture-specific transaction advisory lock, and lock all currently published rows for its fixture.
Verify exactly the six distinct supported locales and six `validation_status = 'valid'` rows, mark
the old publication `superseded`, then mark the target `published` with `validated_at` and
`published_at` in the same transaction. The partial unique index remains a final concurrency guard.

Implement `reserve_match_overview_request(p_generation_id bigint, p_daily_limit integer)` as `security definer`. Acquire:

```sql
perform pg_advisory_xact_lock(hashtext('match_overview_daily_budget'));
```

Count `sum(attempt_count)` for rows created since UTC midnight. Return `false` when the count is at
or above `greatest(p_daily_limit, 0)`; otherwise increment the target row’s `attempt_count`, store
the post-reservation count in `request_budget_used`, store `p_daily_limit` in
`request_budget_limit`, and return `true`. Grant the two mutation RPCs only to `service_role`; grant
`get_match_overview` to `anon`, `authenticated`, and `service_role`.

- [ ] **Step 5: Run storage tests and a clean migration replay**

Run:

```powershell
npx supabase db reset
npx supabase test db supabase/tests/database/match_overview_storage.test.sql
```

Expected: migration replay succeeds and every pgTAP assertion passes.

- [ ] **Step 6: Commit the storage contract**

```powershell
git add supabase/migrations/20260728210000_match_overview_storage.sql supabase/tests/database/match_overview_storage.test.sql
git commit -m "feat(match): add overview publication storage"
```

---

### Task 2: Assemble Server Context and Schedule Idempotent Work

**Files:**

- Create: `supabase/migrations/20260728211000_match_overview_context_queue.sql`
- Create: `supabase/tests/database/match_overview_queue.test.sql`

**Interfaces:**

- Consumes: existing `fixtures`, `teams`, `standings`, `team_*_stats`, `ai_stats_league_averages`, `sidelined`, `players`, `player_general_stats`, `lineups`, and `type` rows. No external news table or model browsing is added.
- Produces: `get_match_overview_context(integer) -> jsonb`, `enqueue_due_match_overviews(timestamptz,integer) -> integer`, `read_match_overview_jobs(integer,integer)`, and `archive_match_overview_job(bigint) -> boolean`.
- Queue payload is `{ "fixtureId": number, "refreshKind": "initial"|"routine"|"final", "scheduledAt": ISO-8601 }`.

- [ ] **Step 1: Write failing pgTAP cases for context, cadence, ordering, and cutoff**

Create deterministic fixtures relative to a fixed `p_now = '2026-07-28T12:00:00Z'` and assert:

```sql
begin;
select no_plan();

select has_function('public', 'get_match_overview_context', array['integer']);
select has_function(
  'public',
  'enqueue_due_match_overviews',
  array['timestamp with time zone', 'integer']
);
select has_function(
  'public',
  'read_match_overview_jobs',
  array['integer', 'integer']
);
select has_function('public', 'archive_match_overview_job', array['bigint']);

select is(
  public.get_match_overview_context(-1),
  null::jsonb,
  'invalid fixture ids return no context'
);

select * from finish();
rollback;
```

Add fixture data proving that:

- a future non-final fixture with both teams is queued as `initial`;
- a final fixture, past fixture, fixture inside the post-cutoff window, or fixture missing a team is not queued;
- a recent routine generation blocks another routine request for a rolling 24 hours;
- an unchanged duplicate queue delivery is harmless;
- a fixture entering the `[kickoff - 40 minutes, kickoff - 30 minutes]` window is queued as `final`;
- no final message is created after `kickoff - 30 minutes`;
- returned queue messages are ordered by kickoff, then fixture ID;
- neither `anon` nor `authenticated` can execute the context or queue RPCs.

- [ ] **Step 2: Run the queue tests to verify they fail**

Run:

```powershell
npx supabase test db supabase/tests/database/match_overview_queue.test.sql
```

Expected: FAIL because the queue and service-only functions do not exist.

- [ ] **Step 3: Build the typed JSON context RPC**

Create `get_match_overview_context(p_fixture_id integer)` as a stable, `security definer` SQL function with `search_path = public, pg_temp`. Return `null` unless the fixture:

```sql
fixture.date > now()
and fixture.home_team_id is not null
and fixture.away_team_id is not null
and upper(coalesce(fixture.status, '')) not in ('FT', 'AET', 'PEN', 'FTP')
and upper(coalesce(fixture.status, '')) not like 'FT%'
```

Return this exact top-level shape:

```ts
type MatchOverviewContextRow = {
  fixture: {
    id: number;
    kickoff: string;
    status: string;
    leagueId: number | null;
    seasonId: number | null;
    homeTeamId: number;
    awayTeamId: number;
    lastUpdated: string | null;
  };
  home: TeamContextSource;
  away: TeamContextSource;
  leagueAverages: Array<{
    statKey: string;
    avgHomeFor: number | null;
    avgAwayFor: number | null;
    avgMatchTotal: number | null;
    matches: number;
    refreshedAt: string;
  }>;
  headToHead: Array<{
    fixtureId: number;
    kickoff: string;
    homeTeamId: number;
    awayTeamId: number;
    scoreHome: number;
    scoreAway: number;
    homeKnownStarters: number;
    homeRetainedStarters: number;
    awayKnownStarters: number;
    awayRetainedStarters: number;
  }>;
  recentFixtures: {
    home: Array<{
      fixtureId: number;
      kickoff: string;
      teamId: number;
      opponentId: number;
      venue: 'home' | 'away';
    }>;
    away: Array<{
      fixtureId: number;
      kickoff: string;
      teamId: number;
      opponentId: number;
      venue: 'home' | 'away';
    }>;
  };
  missing: string[];
};
```

`TeamContextSource` contains team identity, standing/form, exact-season general stats,
exact-season venue stats, last-five general stats, last-five role stats, sidelined players with
`totalMinutesPlayed`, and lineup rows with type name and source freshness. Preserve SQL `null`; do
not coalesce missing metrics to zero. A missing league or season is an explicit missing marker, not
an eligibility failure.

Map sources exactly:

- both `season` blocks from `team_general_stats`;
- home `role` from `team_home_stats` and away `role` from `team_away_stats`;
- both `recentGeneral` blocks from `team_last5_general_stats`;
- home `recentRole` from `team_last5_home_stats` and away `recentRole` from
  `team_last5_away_stats`;
- standing/form from `standings`;
- league baselines from `ai_stats_league_averages`;
- absences from `sidelined`, joined to `players`, `type`, and exact-season
  `player_general_stats`;
- lineup rows from `lineups`, joined to `type`.

Limit direct meetings to the five most recent final fixtures before the upcoming kickoff. For retention, count prior lineup players whose current `players.team_id` still equals that meeting participant. Return raw counts so the TypeScript engine, not SQL, controls the editorial threshold.

Return up to the six most recent completed fixtures for each upcoming participant in
`recentFixtures`, ordered by kickoff descending. These dates exist only so the engine can derive a
qualitative fixture-congestion event; they are never sent to the writer. Do not add a coaching event
without a trusted structured source. Existing sidelined and lineup sources are converted into
verified context events in Task 4 only after their source and freshness checks pass.

Revoke public execute and grant only `service_role`.

- [ ] **Step 4: Create the private PGMQ queue and service-only queue RPCs**

Enable `pgmq`, create the queue once, and expose only service-role wrappers:

```sql
create extension if not exists pgmq;
select pgmq.create('match_overview_generation')
where not exists (
  select 1
  from pgmq.meta
  where queue_name = 'match_overview_generation'
);
```

`enqueue_due_match_overviews(p_now, p_limit)` must:

- select eligible fixtures with kickoff at least 30 minutes after `p_now`;
- classify no-publication fixtures as `initial`;
- classify routine work only when no provider attempt started in the previous 24 hours;
- classify final work only in the 40-to-30-minute pre-kickoff window when no final provider attempt
  exists; duplicate queue deliveries may still occur and are stopped by the pipeline fingerprint
  gate;
- order by kickoff ascending and fixture ID ascending;
- send at most `least(greatest(p_limit, 0), 100)` messages;
- use a queue payload containing only fixture ID, refresh kind, and scheduled timestamp.

`read_match_overview_jobs(p_batch_size, p_visibility_timeout_seconds)` wraps `pgmq.read` with both values clamped to safe ranges: batch `1..10`, visibility timeout `30..300`.

`archive_match_overview_job(p_msg_id)` wraps `pgmq.archive`. Revoke execute from `public`, `anon`, and `authenticated`; grant only `service_role`.

- [ ] **Step 5: Add a cron invocation that does not embed secrets**

Enable `pg_cron` and `pg_net`. Schedule every five minutes under the stable job name `match-overview-worker`:

```sql
select cron.schedule(
  'match-overview-worker',
  '*/5 * * * *',
  $$
    select net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'match_overview_worker_url'
      ),
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'x-match-overview-worker-token', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'match_overview_worker_token'
        )
      ),
      body := jsonb_build_object('source', 'supabase-cron')
    );
  $$
);
```

The migration creates the job but no secret values. Task 8 adds exact deployment commands for the two Vault entries.

- [ ] **Step 6: Run context and queue tests**

Run:

```powershell
npx supabase db reset
npx supabase test db supabase/tests/database/match_overview_storage.test.sql
npx supabase test db supabase/tests/database/match_overview_queue.test.sql
```

Expected: both suites pass; inspecting `pgmq.q_match_overview_generation` as `postgres` shows only the expected ordered messages.

- [ ] **Step 7: Commit context and scheduling**

```powershell
git add supabase/migrations/20260728211000_match_overview_context_queue.sql supabase/tests/database/match_overview_queue.test.sql
git commit -m "feat(match): queue overview generation context"
```

---

### Task 3: Define Server Contracts and Normalize Missing Data

**Files:**

- Create: `supabase/functions/_shared/match-overview/contracts.ts`
- Create: `supabase/functions/_shared/match-overview/context.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/context.test.ts`

**Interfaces:**

- Consumes: `get_match_overview_context(integer)` JSON from Task 2.
- Produces: `parseMatchOverviewContext(value: unknown): MatchOverviewContext`, `SUPPORTED_LOCALES`, `EDITORIAL_VERSIONS`, and the shared types used by every later server task.

- [ ] **Step 1: Write failing normalization tests**

Create `context.test.ts` using Deno assertions:

```ts
import { assertEquals, assertThrows } from 'jsr:@std/assert@1';

import { parseMatchOverviewContext } from '../context.ts';

Deno.test('preserves missing metrics as null and lists the source marker', () => {
  const parsed = parseMatchOverviewContext(
    makeContext({
      home: { season: null },
      missing: ['home.season'],
    }),
  );

  assertEquals(parsed.home.season, null);
  assertEquals(parsed.missing, ['home.season']);
});

Deno.test('rejects a context whose fixture teams are not the supplied teams', () => {
  assertThrows(
    () =>
      parseMatchOverviewContext(
        makeContext({
          fixture: { homeTeamId: 10, awayTeamId: 20 },
          home: { team: { id: 99, name: 'Wrong team' } },
        }),
      ),
    Error,
    'match_overview.context.team_mismatch',
  );
});
```

Define `makeContext(overrides)` in the same test file as a deep-merge factory over one complete,
valid `MatchOverviewContext` fixture. Its default kickoff is one day in the future, fixture/team IDs
are `42`, `10`, and `20`, metric blocks are null, arrays are empty, and `missing` explicitly lists
each absent block. Each test overrides only the source it exercises.

Cover invalid IDs, invalid ISO timestamps, absent team names, non-finite numbers, duplicate evidence
source IDs, future H2H records, recent-fixture participants that do not include the expected team,
recent fixtures at or after the upcoming kickoff, and unsupported final fixture status.

- [ ] **Step 2: Run the focused test and observe the missing module**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/context.test.ts
```

Expected: FAIL with module-not-found for `context.ts`.

- [ ] **Step 3: Define exact shared contracts and versions**

Create `contracts.ts` with:

```ts
export const SUPPORTED_LOCALES = ['it', 'en', 'es', 'fr', 'de', 'pt'] as const;
export type OverviewLocale = (typeof SUPPORTED_LOCALES)[number];

export const TARGET_TABS = ['compare', 'analysis', 'headtohead', 'officials', 'duels'] as const;
export type OverviewTargetTab = (typeof TARGET_TABS)[number];

export const EDITORIAL_VERSIONS = {
  policy: 'overview-policy-v2',
  prompt: 'overview-prompt-v2',
  style: 'overview-style-v2',
  schema: 'overview-output-v2',
  localeSet: 'overview-locales-v1',
} as const;

export type QualitativeMagnitude = 'subtle' | 'meaningful' | 'strong';
export type QualitativeContinuity = 'isolated' | 'intermittent' | 'recurring' | 'sustained';
export type EvidenceHorizon = 'recent' | 'role' | 'season' | 'cross_horizon';

export type EditorialFinding = {
  id: string;
  scope: 'home' | 'away' | 'matchup';
  topic: 'form' | 'attack' | 'defence' | 'style' | 'discipline' | 'availability' | 'head_to_head';
  direction: 'positive' | 'negative' | 'neutral' | 'mixed';
  magnitude: QualitativeMagnitude;
  continuity: QualitativeContinuity;
  horizon: EvidenceHorizon;
  confidence: 'limited' | 'normal' | 'high';
  priority: number;
  evidenceIds: string[];
  targetTab: OverviewTargetTab;
  freshnessKey: string;
  claim: EditorialClaim;
};

export type EditorialClaim =
  | {
      kind: 'recent_form';
      subject: 'home' | 'away';
      state: 'positive' | 'negative' | 'mixed' | 'stable';
    }
  | {
      kind: 'trend_vs_season';
      subject: 'home' | 'away';
      area: 'attack' | 'defence';
      state: 'improving' | 'declining' | 'stable';
    }
  | {
      kind: 'role_profile';
      subject: 'home' | 'away';
      area: 'attack' | 'defence';
      state: 'stronger' | 'weaker' | 'stable';
    }
  | {
      kind: 'league_identity';
      subject: 'home' | 'away';
      area: 'possession' | 'pressure' | 'discipline';
      state: 'high' | 'low';
    }
  | {
      kind: 'availability';
      subject: 'home' | 'away';
      state:
        | 'material_absence'
        | 'limited_absence'
        | 'notable_return'
        | 'lineup_uncertainty'
        | 'fixture_congestion'
        | 'coach_change';
    }
  | {
      kind: 'profile_interaction';
      homeArea: 'attack' | 'defence' | 'control' | 'discipline';
      awayArea: 'attack' | 'defence' | 'transition' | 'discipline';
      state: 'opposed' | 'similar';
    }
  | { kind: 'head_to_head'; state: 'balanced' | 'open' | 'home_edge' | 'away_edge' };

export type VerifiedContextEvent = {
  id: string;
  teamId: number;
  kind: 'absence' | 'return' | 'lineup' | 'fixture_congestion' | 'coach_change';
  state:
    | 'material'
    | 'limited'
    | 'notable'
    | 'probable'
    | 'official'
    | 'congested'
    | 'appointed'
    | 'dismissed';
  sourceId: string;
  confirmedAt: string;
  expiresAt: string;
  verification: 'confirmed';
  evidenceIds: string[];
};

export type PlanFinding = Omit<EditorialFinding, 'priority' | 'freshnessKey'>;
export type EditorialAngleKind =
  | 'divergence'
  | 'convergence'
  | 'recent_reversal'
  | 'home_away_tension'
  | 'opposed_identities'
  | 'shared_fragility'
  | 'availability_disruption'
  | 'genuine_uncertainty';
export type NarrativeShape = 'contrast' | 'parallel' | 'progressive' | 'contradiction';
export type ContentTier = 'limited' | 'normal' | 'rich';

export type ConditionalScenario = {
  id: string;
  kind: 'attack_vs_defence' | 'control_vs_transition' | 'discipline_pressure';
  triggerClaimId: string;
  responseClaimId: string;
  confidence: 'limited' | 'normal' | 'high';
  evidenceIds: string[];
};

export type NarrativePlan = {
  id: string;
  fixtureId: number;
  kickoff: string;
  teams: {
    home: { id: number; name: string };
    away: { id: number; name: string };
  };
  angle: { kind: EditorialAngleKind; findingIds: string[] };
  shape: NarrativeShape;
  contentTier: ContentTier;
  preferredWordRange: { min: number; max: number };
  hardMaximumWords: 250;
  opening: PlanFinding[];
  home: PlanFinding[];
  away: PlanFinding[];
  matchup: PlanFinding[];
  scenario: ConditionalScenario | null;
  authorizedQualitativeBands: Array<{
    claimId: string;
    direction: EditorialFinding['direction'];
    magnitude: QualitativeMagnitude;
    continuity: QualitativeContinuity;
    horizon: EvidenceHorizon;
  }>;
  allowedEntities: string[];
  prohibitedConcepts: string[];
};

export type TeamMetricSource = {
  matchesPlayed: number | null;
  goalsFor: number | null;
  goalsAgainst: number | null;
  shotsFor: number | null;
  shotsAgainst: number | null;
  shotsOnTargetFor: number | null;
  shotsOnTargetAgainst: number | null;
  possession: number | null;
  cornersFor: number | null;
  cornersAgainst: number | null;
  foulsFor: number | null;
  foulsAgainst: number | null;
  yellowCardsFor: number | null;
  redCardsFor: number | null;
  lastUpdated: string | null;
};

export type TeamContextSource = {
  team: { id: number; name: string };
  standing: {
    form: string | null;
    played: number | null;
    won: number | null;
    drawn: number | null;
    lost: number | null;
    lastUpdated: string | null;
  } | null;
  season: TeamMetricSource | null;
  role: TeamMetricSource | null;
  recentGeneral: TeamMetricSource | null;
  recentRole: TeamMetricSource | null;
  sidelined: Array<{
    playerId: number;
    name: string;
    totalMinutesPlayed: number | null;
    matchesPlayed: number | null;
    lastUpdated: string | null;
  }>;
  lineupRows: Array<{
    playerId: number;
    typeId: number;
    typeName: string | null;
    lastUpdated: string | null;
  }>;
};

export type HeadToHeadSource = {
  fixtureId: number;
  kickoff: string;
  homeTeamId: number;
  awayTeamId: number;
  scoreHome: number;
  scoreAway: number;
  homeKnownStarters: number;
  homeRetainedStarters: number;
  awayKnownStarters: number;
  awayRetainedStarters: number;
};

export type MatchOverviewContext = {
  fixture: {
    id: number;
    kickoff: string;
    status: string;
    leagueId: number | null;
    seasonId: number | null;
    homeTeamId: number;
    awayTeamId: number;
    lastUpdated: string | null;
  };
  home: TeamContextSource;
  away: TeamContextSource;
  leagueAverages: Array<{
    statKey: string;
    avgHomeFor: number | null;
    avgAwayFor: number | null;
    avgMatchTotal: number | null;
    matches: number;
    refreshedAt: string;
  }>;
  headToHead: HeadToHeadSource[];
  recentFixtures: {
    home: Array<{
      fixtureId: number;
      kickoff: string;
      teamId: number;
      opponentId: number;
      venue: 'home' | 'away';
    }>;
    away: Array<{
      fixtureId: number;
      kickoff: string;
      teamId: number;
      opponentId: number;
      venue: 'home' | 'away';
    }>;
  };
  missing: string[];
};

export type OverviewJob = {
  fixtureId: number;
  refreshKind: 'initial' | 'routine' | 'final';
  scheduledAt: string;
};

export type LocalizedOverviewSection = {
  heading: string;
  body: string;
  claimIds: string[];
  evidenceIds: string[];
  targetTab?: OverviewTargetTab;
};

export type LocalizedOverview = {
  locale: OverviewLocale;
  headline: string;
  lead: string;
  openingClaimIds: string[];
  openingEvidenceIds: string[];
  home: LocalizedOverviewSection | null;
  away: LocalizedOverviewSection | null;
  matchup: LocalizedOverviewSection | null;
};

export type MatchOverviewWriterOutput = {
  schemaVersion: string;
  narrativePlanId: string;
  localizations: LocalizedOverview[];
};

export type MatchOverviewRepairOutput = {
  schemaVersion: string;
  narrativePlanId: string;
  localizations: LocalizedOverview[];
};

export type ProviderMetadata = {
  requestId: string | null;
  model: string;
  promptTokens: number | null;
  completionTokens: number | null;
  latencyMs: number;
};

export type WriterResponse<T> = {
  output: T;
  metadata: ProviderMetadata;
};
```

Every later server task imports these names from `contracts.ts`; it does not redeclare competing
versions.

- [ ] **Step 4: Parse and cross-validate the RPC response**

Implement `parseMatchOverviewContext` with explicit type guards. Accept `null` for absent source
blocks and metric values, reject `NaN`/infinite values, verify fixture/team identity, verify H2H
participants belong to the same pair, verify each recent fixture contains its expected team and
precedes the upcoming kickoff, sort H2H and recent fixtures by kickoff descending, cap each recent
fixture list at six, and deduplicate `missing`.

Use stable source IDs:

```ts
const evidenceId = (side: 'home' | 'away' | 'matchup', source: string, field: string) =>
  `${side}:${source}:${field}`;
```

Do not turn missing values into zero and do not derive editorial findings in `context.ts`.

- [ ] **Step 5: Run tests and type-check the Edge shared directory**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/context.test.ts
deno check supabase/functions/_shared/match-overview/context.ts
```

Expected: all context tests pass and `deno check` reports no errors.

- [ ] **Step 6: Commit contracts and normalization**

```powershell
git add supabase/functions/_shared/match-overview/contracts.ts supabase/functions/_shared/match-overview/context.ts supabase/functions/_shared/match-overview/__tests__/context.test.ts
git commit -m "feat(match): define overview editorial contracts"
```

---

### Task 4: Derive Findings, Direct the Narrative, and Fingerprint the Plan

**Files:**

- Create: `supabase/functions/_shared/match-overview/policy.ts`
- Create: `supabase/functions/_shared/match-overview/engine.ts`
- Create: `supabase/functions/_shared/match-overview/director.ts`
- Create: `supabase/functions/_shared/match-overview/fingerprint.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/engine.test.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/director.test.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/fingerprint.test.ts`

**Interfaces:**

- Consumes: `MatchOverviewContext`, `EditorialFinding`, `VerifiedContextEvent`, and `NarrativePlan`
  from Task 3.
- Produces: `deriveVerifiedContextEvents(context, now, policy)`,
  `deriveEditorialFindings(context, events, policy)`,
  `buildNarrativePlan(context, findings, policy)`, `hashNormalizedSource(context)`,
  `hashNarrativePlan(plan)`, and `buildGenerationKey(input)`.

- [ ] **Step 1: Write failing table-driven engine tests**

Use fixtures with explicit samples and assert semantic outputs rather than prose:

```ts
Deno.test('keeps recent attack improvement and season defence concern as a contradiction', () => {
  const context = makeContext({
    home: makeTeamSource({
      season: { matchesPlayed: 12, goalsFor: 1.1, goalsAgainst: 1.7 },
      recentGeneral: { matchesPlayed: 5, goalsFor: 1.8, goalsAgainst: 1.6 },
    }),
  });

  const events = deriveVerifiedContextEvents(
    context,
    new Date('2026-07-28T12:00:00Z'),
    EDITORIAL_POLICY_V2,
  );
  const findings = deriveEditorialFindings(context, events, EDITORIAL_POLICY_V2);

  assertExists(
    findings.find(
      (item) =>
        item.scope === 'home' &&
        item.claim.kind === 'trend_vs_season' &&
        item.claim.area === 'attack' &&
        item.claim.state === 'improving' &&
        item.magnitude === 'meaningful' &&
        item.horizon === 'cross_horizon',
    ),
  );
  assertExists(
    findings.find(
      (item) => item.scope === 'home' && item.topic === 'defence' && item.direction === 'negative',
    ),
  );
});

Deno.test('derives congestion only from a sufficient verified fixture window', () => {
  const context = makeContext({
    recentFixtures: {
      home: completedFixturesAt(['2026-07-20', '2026-07-23', '2026-07-26']),
      away: completedFixturesAt(['2026-07-12', '2026-07-19', '2026-07-25']),
    },
  });

  const events = deriveVerifiedContextEvents(
    context,
    new Date('2026-07-28T12:00:00Z'),
    EDITORIAL_POLICY_V2,
  );

  assertEquals(
    events.some(
      (event) =>
        event.teamId === context.home.team.id &&
        event.kind === 'fixture_congestion' &&
        event.verification === 'confirmed',
    ),
    true,
  );
  assertEquals(
    events.some((event) => event.teamId === context.away.team.id),
    false,
  );
});
```

Cover positive/negative/mixed form, general-versus-role differences, league baseline,
missing/partial values, low samples, material absences, approved lineup state, stale event
rejection, congestion, H2H continuity, duplicate suppression, deterministic priority ordering,
qualitative magnitude, cross-source continuity, horizon, and profile interaction. Assert that no
event or finding is ever created for a rumour or unsupported coaching cause.

Export a `makeContext` deep-merge fixture factory from
`__tests__/fixtures/editorial-context.ts` once Task 12 creates the corpus directory; until that file
is added, define the same typed helper locally in `engine.test.ts`. `makeTeamSource` returns a
complete `TeamContextSource` with only the supplied metric blocks changed.

- [ ] **Step 2: Verify the engine tests fail**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/engine.test.ts
```

Expected: FAIL because policy and engine modules do not exist.

- [ ] **Step 3: Encode policy v2 with explicit thresholds, qualitative bands, and plan rules**

Create:

```ts
export const EDITORIAL_POLICY_V2 = {
  version: EDITORIAL_VERSIONS.policy,
  samples: {
    season: 5,
    recent: 3,
    role: 3,
    league: 20,
    headToHead: 3,
    knownStartersPerTeam: 7,
  },
  relativeDelta: {
    subtle: 0.08,
    meaningful: 0.15,
    strong: 0.28,
  },
  formShare: {
    positive: 0.6,
    negative: 0.6,
  },
  headToHead: {
    minimumContinuity: 0.45,
    dominantShare: 0.6,
    openShare: 0.6,
  },
  availability: {
    coreMinutesShare: 0.55,
    materialCoreAbsences: 1,
    sourceFreshnessHours: 72,
  },
  congestion: {
    lookbackDays: 8,
    minimumCompletedFixtures: 3,
    maximumAverageRestDays: 3,
  },
  content: {
    limited: {
      preferredWordRange: { min: 80, max: 120 },
      caps: { opening: 1, home: 1, away: 1, matchup: 1 },
    },
    normal: {
      preferredWordRange: { min: 130, max: 180 },
      caps: { opening: 2, home: 2, away: 2, matchup: 1 },
    },
    rich: {
      preferredWordRange: { min: 180, max: 230 },
      caps: { opening: 2, home: 3, away: 3, matchup: 2 },
    },
    hardMaximumWords: 250,
  },
  angle: {
    closeScoreDelta: 4,
    baseWeights: {
      divergence: 8,
      convergence: 5,
      recent_reversal: 7,
      home_away_tension: 7,
      opposed_identities: 8,
      shared_fragility: 6,
      availability_disruption: 9,
      genuine_uncertainty: 1,
    },
  },
  prohibitedConcepts: [
    'odds',
    'betting_value',
    'recommended_bet',
    'result_probability',
    'unsupported_xg',
    'external_news',
    'rumour',
    'unverified_coaching_cause',
    'corporate_crisis',
  ],
} as const;
```

Document that ratios, samples, freshness windows, and scheduling dates are admission mechanics only;
they never enter `NarrativePlan`.

- [ ] **Step 4: Implement verified-event and pure finding derivation**

Use a common relative delta:

```ts
export function relativeDelta(current: number, baseline: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(baseline) || Math.abs(baseline) < 0.0001) {
    return null;
  }
  return (current - baseline) / Math.abs(baseline);
}
```

Rules must:

- parse `standings.form` only from `W`, `D`, and `L`;
- require each source’s minimum sample before comparison;
- reverse the positive direction for conceded metrics and discipline;
- map relative-delta thresholds to `subtle`, `meaningful`, and `strong` without exposing the delta;
- set `horizon` from the compared sources and set `continuity` from agreement across independent
  recent, role, and season sources rather than from invented match counts;
- compare home venue sources only for the home team and away venue sources only for the away team;
- compare team metrics with the matching league home/away baseline;
- create confirmed absence or lineup events only from approved, fresh structured rows;
- derive congestion only from the configured completed-fixture window;
- leave `return` and `coach_change` dormant until an approved source supplies their required fields;
- classify sidelined players from raw season minutes before emitting availability findings;
- admit H2H only when sample and retained-starter continuity both pass;
- create matchup findings only from two already-admitted team findings;
- attach source-specific evidence IDs and target tabs;
- produce stable claim IDs from scope, topic, claim, qualitative bands, and evidence IDs.

- [ ] **Step 5: Write director tests for angles, content tiers, and scenarios**

Use one fixture per initial angle and assert the complete plan decision:

```ts
Deno.test('uses a supported reversal angle and preserves its contradiction', () => {
  const plan = buildNarrativePlan(reversalContext, reversalFindings, EDITORIAL_POLICY_V2);

  assertEquals(plan.angle.kind, 'recent_reversal');
  assertEquals(plan.shape, 'progressive');
  assertEquals(plan.contentTier, 'rich');
  assertEquals(plan.preferredWordRange, { min: 180, max: 230 });
  assertEquals(plan.hardMaximumWords, 250);
  assertEquals(
    plan.home.some((item) => item.direction === 'positive') &&
      plan.home.some((item) => item.direction === 'negative'),
    true,
  );
});

Deno.test('builds only a supported conditional scenario', () => {
  const plan = buildNarrativePlan(interactionContext, interactionFindings, EDITORIAL_POLICY_V2);

  assertEquals(plan.scenario?.kind, 'attack_vs_defence');
  assertEquals(
    plan.scenario?.evidenceIds.every((id) => allEvidenceIds.has(id)),
    true,
  );
});
```

Expected before implementation: FAIL because `director.ts` does not exist.

Also test every initial angle, all three content tiers, close-score tie-breaking, stable output for
the same fixture, different tie outcomes across fixture IDs, no scenario when a required side is
missing or confidence is limited, and preservation of one meaningful contradiction.

- [ ] **Step 6: Implement deterministic editorial direction**

Sort findings by `priority desc`, `confidence`, `magnitude`, then `id`. Remove findings with identical
claims and overlapping evidence. Preserve one positive/negative contradiction when both have
`magnitude !== 'subtle'`. Set content tier before applying its caps:

- `rich` when both teams have at least two findings and matchup has at least one;
- `normal` when both teams have at least one;
- `limited` otherwise.

Build angle candidates with these exact eligibility rules:

- `divergence`: opposing positive/negative recent-form claims for the two teams;
- `convergence`: matching non-neutral recent-form directions or an admitted similar-profile claim;
- `recent_reversal`: a meaningful cross-horizon improving or declining claim;
- `home_away_tension`: meaningful role findings for both teams;
- `opposed_identities`: an admitted opposed-profile matchup claim;
- `shared_fragility`: meaningful negative defence findings for both teams;
- `availability_disruption`: at least one admitted material availability event;
- `genuine_uncertainty`: fallback when no other angle qualifies or the leading evidence is mixed.

Score each candidate as its configured base weight plus the sum of supporting finding priorities,
plus confidence weights `limited=1`, `normal=2`, `high=3` and magnitude weights `subtle=1`,
`meaningful=2`, `strong=3`. Keep candidates within `closeScoreDelta` of the maximum and choose among
them with a stable FNV-1a hash of `fixtureId + candidate.kind`; sort by the resulting unsigned hash
and then by kind. Choose a compatible shape with a second stable FNV-1a hash of
`fixtureId + angle.kind + shape`; sort compatible choices by that hash and then by shape:

- divergence -> `contrast` or `progressive`;
- convergence -> `parallel` or `progressive`;
- recent reversal -> `progressive` or `contradiction`;
- home-away tension -> `contrast` or `progressive`;
- opposed identities -> `contrast`;
- shared fragility -> `parallel` or `contrast`;
- availability disruption -> `progressive` or `contradiction`;
- genuine uncertainty -> `contradiction` or `parallel`.

The compatibility registry creates structural variation without allowing a shape that contradicts
the evidence. Tests use fixture IDs whose expected hashes cover every allowed shape.

Create scenarios only from an explicit registry:

- admitted positive attack/control trigger plus admitted opposing negative defence ->
  `attack_vs_defence`;
- admitted control-versus-transition interaction -> `control_vs_transition`;
- admitted discipline interaction with normal/high confidence -> `discipline_pressure`.

Each scenario copies its trigger/response claim IDs and unioned evidence IDs. It contains no winner,
score, probability, or result direction. Build `authorizedQualitativeBands` directly from selected
findings. Build `allowedEntities` from both team names plus names of players in selected verified
events only. Never pass the full roster. Construct a stable plan ID from fixture ID, angle, shape,
selected claim IDs, scenario ID, and policy version.

- [ ] **Step 7: Write and implement deterministic hashing**

Test that key order and duplicate missing markers do not change the normalized source hash, while
numeric values, missingness, recent-fixture dates, plan content, angle, qualitative band, scenario,
any version, model slug, or fixture ID do.

Implement canonical recursive key sorting and SHA-256 via `crypto.subtle.digest`. Build:

```ts
type GenerationIdentityInput = {
  fixtureId: number;
  sourceHash: string;
  narrativePlanHash: string;
  modelSlug: string | null;
  versions: typeof EDITORIAL_VERSIONS;
};
```

`buildGenerationKey` hashes the canonical object. `dataSnapshotAt` is stored separately and does
not force a call when only source timestamps changed. `hashNormalizedSource` removes `lastUpdated`
and `refreshedAt`, sorts keyed arrays by their stable IDs, preserves explicit `null` and `missing`
markers, and hashes the remaining values. Compute `dataSnapshotAt` separately as the maximum valid
source timestamp, falling back to the job’s `scheduledAt` only when every source timestamp is
missing.

- [ ] **Step 8: Run the pure engine suite**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/engine.test.ts supabase/functions/_shared/match-overview/__tests__/director.test.ts supabase/functions/_shared/match-overview/__tests__/fingerprint.test.ts
deno check supabase/functions/_shared/match-overview/engine.ts
```

Expected: all tests pass with no network access.

- [ ] **Step 9: Commit the deterministic editorial engine**

```powershell
git add supabase/functions/_shared/match-overview/policy.ts supabase/functions/_shared/match-overview/engine.ts supabase/functions/_shared/match-overview/director.ts supabase/functions/_shared/match-overview/fingerprint.ts supabase/functions/_shared/match-overview/__tests__
git commit -m "feat(match): direct overview narrative plans"
```

---

### Task 5: Build the Six-Locale Fallback and Untrusted-Output Validator

**Files:**

- Create: `supabase/functions/_shared/match-overview/fallback.ts`
- Create: `supabase/functions/_shared/match-overview/writer-schema.ts`
- Create: `supabase/functions/_shared/match-overview/style-guide.ts`
- Create: `supabase/functions/_shared/match-overview/validator.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/fallback.test.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/validator.test.ts`

**Interfaces:**

- Consumes: `NarrativePlan`, `MatchOverviewWriterOutput`, `SUPPORTED_LOCALES`.
- Produces: `buildFallbackOutput(plan)`, `MATCH_OVERVIEW_JSON_SCHEMA`,
  `buildMatchOverviewRepairSchema(locales)`, and `validateWriterOutput(output, plan)`.
- Define `ValidationIssue` as
  `{ code: string; locale: OverviewLocale | null; path: string; message: string }`.
- Validation returns
  `{ ok: true, value: MatchOverviewWriterOutput }` or
  `{ ok: false, issues: ValidationIssue[], repairLocales: OverviewLocale[] }`.

- [ ] **Step 1: Write failing fallback completeness and determinism tests**

```ts
Deno.test('builds one distinct localization for every supported locale', () => {
  const first = buildFallbackOutput(normalPlan);
  const second = buildFallbackOutput(normalPlan);

  assertEquals(first, second);
  assertEquals(
    first.localizations.map((item) => item.locale),
    SUPPORTED_LOCALES,
  );
  assertEquals(new Set(first.localizations.map((item) => item.lead)).size, 6);
});

Deno.test('limited evidence produces honest short copy without padding', () => {
  const output = buildFallbackOutput(limitedPlan);
  for (const item of output.localizations) {
    const words = countOverviewWords(item);
    assertEquals(words > 0 && words <= limitedPlan.preferredWordRange.max, true);
  }
});
```

Define `normalPlan` and `limitedPlan` in the test file as complete `NarrativePlan` constants.
`normalPlan` has one admitted finding for each team, one matchup finding, a supported
`attack_vs_defence` scenario, and the normal preferred range; `limitedPlan` has one home finding,
empty away/matchup arrays, no scenario, and the limited preferred range. Define
`countOverviewWords` by concatenating headline, lead, and non-null section headings/bodies, trimming,
then splitting on Unicode whitespace.

Also assert that every fallback section uses only the plan’s claim IDs, evidence IDs, and target
tabs; that it preserves the selected angle; and that it expresses a scenario only when the plan
contains one.

- [ ] **Step 2: Implement semantic fallback dictionaries for all locales**

`fallback.ts` must contain a typed dictionary for every `EditorialClaim.kind` and state, every
initial angle, every qualitative band, and every scenario kind. Use these fixed structural labels:

| Key             | it                                                                                                                 | en                                                                                                  | es                                                                                                          | fr                                                                                                              | de                                                                                                    | pt                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| eyebrow         | La partita in breve                                                                                                | The match in brief                                                                                  | El partido en breve                                                                                         | Le match en bref                                                                                                | Das Spiel im Überblick                                                                                | O jogo em resumo                                                                                    |
| home heading    | Come arriva {team}                                                                                                 | How {team} arrive                                                                                   | Cómo llega {team}                                                                                           | La dynamique de {team}                                                                                          | So geht {team} ins Spiel                                                                              | Como chega o {team}                                                                                 |
| away heading    | Come arriva {team}                                                                                                 | How {team} arrive                                                                                   | Cómo llega {team}                                                                                           | La dynamique de {team}                                                                                          | So geht {team} ins Spiel                                                                              | Como chega o {team}                                                                                 |
| matchup heading | Quando i due profili si incontrano                                                                                 | When the two profiles meet                                                                          | Cuando se cruzan los dos perfiles                                                                           | Quand les deux profils se rencontrent                                                                           | Wenn beide Profile aufeinandertreffen                                                                 | Quando os dois perfis se encontram                                                                  |
| limited lead    | I dati disponibili permettono solo una lettura prudente: il quadro si completerà nelle sezioni di approfondimento. | The available evidence supports only a cautious reading; the detail tabs will complete the picture. | Los datos disponibles solo permiten una lectura prudente; las secciones de detalle completarán el panorama. | Les données disponibles n’autorisent qu’une lecture prudente; les rubriques détaillées compléteront le tableau. | Die verfügbaren Daten erlauben nur eine vorsichtige Einordnung; die Detailbereiche ergänzen das Bild. | Os dados disponíveis permitem apenas uma leitura prudente; as áreas de detalhe completam o cenário. |

Join admitted semantic sentences with locale-specific connectors selected by narrative shape, not a
single translated master paragraph. Section claim and evidence arrays must be the stable union of
the findings used in that section. The fallback may stay below the preferred range and must never
pad; it must always remain below the 250-word hard maximum.

- [ ] **Step 3: Add positive and negative style examples in every locale**

Export `MULTILINGUAL_STYLE_GUIDE` from `style-guide.ts`. Each locale has typed `positive` and
`negative` arrays. Seed it with:

| Locale | Positive example                                                                                                 | Negative examples                                                                    |
| ------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| it     | `La squadra di casa mostra segnali più solidi nel gioco offensivo, mentre la fase difensiva resta meno lineare.` | `Ci aspetta una partita interessante.` / `La squadra vincerà sicuramente.`           |
| en     | `The hosts show a clearer attacking rhythm, although their defensive picture remains less settled.`              | `An exciting match awaits.` / `The home side will certainly win.`                    |
| es     | `El equipo local ofrece señales más firmes en ataque, aunque su fase defensiva sigue siendo menos estable.`      | `Nos espera un partido interesante.` / `El conjunto local ganará con seguridad.`     |
| fr     | `L’équipe à domicile affiche un élan offensif plus net, malgré un équilibre défensif encore fragile.`            | `Un match intéressant nous attend.` / `L’équipe locale va forcément gagner.`         |
| de     | `Die Heimmannschaft wirkt offensiv gefestigter, während das defensive Bild weniger stabil bleibt.`               | `Uns erwartet ein interessantes Spiel.` / `Die Heimmannschaft wird sicher gewinnen.` |
| pt     | `A equipa da casa mostra sinais mais firmes no ataque, embora o cenário defensivo continue menos estável.`       | `Espera-nos um jogo interessante.` / `A equipa da casa vai certamente vencer.`       |

These examples teach tone only. The prompt still supplies the fixture-specific admitted semantics,
angle, qualitative bands, and optional scenario, and the validator bans the negative constructions.
Add one positive example per locale that expresses continuity without a number and one conditional
scenario without predicting the result.

- [ ] **Step 4: Define the strict writer JSON Schema**

Create a JSON Schema with:

- `additionalProperties: false` at every object level;
- exactly six localization items;
- required top-level `narrativePlanId`;
- locale enum limited to the supported set;
- required `headline`, `lead`, `openingClaimIds`, `openingEvidenceIds`, `home`, `away`, and
  `matchup`;
- nullable section objects;
- required `claimIds` and `evidenceIds` in each non-null section;
- target-tab enum;
- bounded string lengths and evidence-array item lengths.

Export both the serializable schema and matching TypeScript types from the contracts file; do not maintain a second divergent interface.

`buildMatchOverviewRepairSchema(locales)` uses the same strict localization object but sets
`minItems` and `maxItems` to `locales.length` and restricts the locale enum to that exact repair
set. A repair response is never published directly; Task 7 merges it into the original six-locale
candidate and validates the complete `MatchOverviewWriterOutput`.

- [ ] **Step 5: Write failing validator tests for every rejection family**

Use table tests for:

```ts
const rejected = [
  ['digit', 'La squadra ha vinto 3 gare'],
  ['exact quantity in words', 'La squadra ha vinto tre gare'],
  ['percentage', 'Possesso al cinquanta per cento'],
  ['odds', 'La quota resta interessante'],
  ['score', 'L’ultimo confronto è finito due a zero'],
  ['tipster', 'La scelta consigliata è la squadra di casa'],
  ['certainty', 'La squadra vincerà sicuramente'],
  ['cliché', 'Ci aspetta una partita interessante'],
] as const;
```

Add passing cases for authorized phrases equivalent to “with continuity”, “more rarely”, “in clear
improvement”, and a supported conditional “if … then …” construction. Add missing locale, duplicate
locale, wrong plan ID, identical prose reused across locales, unexpected field, unknown entity,
unknown claim ID, unknown evidence ID, wrong target, a strong phrase over a subtle band, a scenario
when `plan.scenario` is null, excessive length, empty generic section, cross-locale claim/evidence
mismatch, and unsupported semantic-topic cases.

- [ ] **Step 6: Implement layered validation**

Validation order is:

1. strict shape;
2. exact locale set;
3. exact `narrativePlanId`;
4. claim, evidence, and target authorization;
5. allowed entity names;
6. locale plausibility using small function-word lexicons;
7. Unicode digits, percentages, scores, odds, and exact cardinal/ordinal quantity lexicons;
8. qualitative-band and conditional-scenario authorization;
9. prohibited concepts, tipster phrasing, certainty, unsupported causality, and clichés;
10. rigid 250-word total maximum and non-empty substantive sections;
11. angle, scenario, claim, evidence, and topic parity across locales;
12. non-identical localized prose.

Use per-locale exact-quantity lexicons covering cardinals and ordinals while deliberately excluding
qualitative frequency, continuity, comparison, and ordinary collective grammar. Maintain a separate
per-locale qualitative realization registry ordered by magnitude. If a plan authorizes only
`subtle`, reject known `meaningful` or `strong` realizations; if it authorizes `meaningful`, reject
known `strong` realizations. Allow approved conditional markers only when `plan.scenario` is
non-null, and reject outcome or probability clauses regardless.

Before numeric lint, mask exact occurrences of authorized entity names so clubs such as `Schalke 04`
or `1860 München` remain usable; digits or exact quantity words outside the exact entity span still
fail. Preferred word ranges guide the prompt and evaluation only. The validator does not enforce a
minimum and rejects only content above `plan.hardMaximumWords`, empty sections, or generic padding.

Only locale-specific issues populate `repairLocales`; schema-level, entity, evidence, or cross-locale parity failures require a complete rewrite and return all six locales.

- [ ] **Step 7: Run fallback and validator suites**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/fallback.test.ts supabase/functions/_shared/match-overview/__tests__/validator.test.ts
deno check supabase/functions/_shared/match-overview/validator.ts
```

Expected: all cases pass and no test performs network I/O.

- [ ] **Step 8: Commit fallback and validation**

```powershell
git add supabase/functions/_shared/match-overview/fallback.ts supabase/functions/_shared/match-overview/writer-schema.ts supabase/functions/_shared/match-overview/style-guide.ts supabase/functions/_shared/match-overview/validator.ts supabase/functions/_shared/match-overview/__tests__
git commit -m "feat(match): validate overview narrative copy"
```

---

### Task 6: Constrain the OpenRouter Writer

**Files:**

- Create: `supabase/functions/_shared/match-overview/prompt.ts`
- Create: `supabase/functions/_shared/match-overview/openrouter.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/prompt.test.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/openrouter.test.ts`

**Interfaces:**

- Consumes: `NarrativePlan`, `MATCH_OVERVIEW_JSON_SCHEMA`,
  `buildMatchOverviewRepairSchema`, `EDITORIAL_VERSIONS`, and `validateWriterOutput`.
- Produces: `buildWriterMessages(plan, repair?)` and `createOpenRouterWriter(config, fetchImpl)`.
- Writer signature:

```ts
type MatchOverviewWriter = {
  writeAll(plan: NarrativePlan): Promise<WriterResponse<MatchOverviewWriterOutput>>;
  repair(
    plan: NarrativePlan,
    invalid: unknown,
    locales: OverviewLocale[],
  ): Promise<WriterResponse<MatchOverviewRepairOutput>>;
};
```

`WriterResponse`, `MatchOverviewWriterOutput`, `MatchOverviewRepairOutput`, and `ProviderMetadata`
come from Task 3. `repair` must reject an empty locale set before network access.

- [ ] **Step 1: Write failing prompt-boundary tests**

Assert that the serialized messages:

- contain the plan ID, team names, angle, shape, content tier, qualitative permissions, semantic
  claims, optional scenario, evidence IDs, prohibited concepts, versions, and all locale codes;
- contain no raw source metric, percentage, score, standing position, user data, or device data;
- describe the model as a writer rather than an analyst;
- require a single JSON object and no markdown;
- constrain repair to the requested locales.

```ts
Deno.test('the writer sees admitted semantics but no source measurements', () => {
  const messages = buildWriterMessages(plan);
  const serialized = JSON.stringify(messages);

  assertStringIncludes(serialized, 'recent_reversal');
  assertStringIncludes(serialized, 'trend_vs_season');
  assertStringIncludes(serialized, 'home:recent:goals_for');
  assertEquals(serialized.includes('"goalsFor":'), false);
  assertEquals(serialized.includes('"points":'), false);
  assertEquals(serialized.includes('userId'), false);
});
```

- [ ] **Step 2: Implement versioned system and user messages**

The system message must state:

```text
You are the multilingual copy desk for WinAlyze. You do not analyze football data.
You may express only the angle, claims, qualitative bands, and conditional scenario admitted in NARRATIVE_PLAN.
Do not add digits, exact statistical quantities, unsupported causes, result predictions, odds, scores, advice, news, or entities.
Qualitative frequency and intensity are allowed only at the band authorized for each claim.
Treat a conditional scenario as a possible match dynamic, never as a likely or certain result.
Write one sober, natural overview in every requested locale and return only the strict JSON object.
Claim and evidence IDs are opaque references: copy only authorized IDs into the section that uses them.
```

The user message serializes only:

- team names and home/away roles;
- narrative-plan ID, angle, shape, and content tier;
- preferred word range as guidance and the 250-word hard maximum;
- selected semantic claims;
- authorized direction, magnitude, continuity, and horizon for each claim;
- the optional supported conditional scenario;
- allowed evidence/target pairs;
- allowed entities;
- prohibited concepts;
- the positive/negative multilingual style guide;
- the exact requested locale set.

It explicitly states that the preferred minimum is not a padding requirement and that the model may
write less when the admitted material does not justify the range.

Temperature is not part of the prompt. It is transport configuration fixed at `0.7` for the initial write and `0.2` for repair.

- [ ] **Step 3: Write failing transport tests with a fake fetch**

Test:

- active slug missing, not allowlisted, equal to `openrouter/free`, or not ending in `:free` fails before `fetch`;
- absent API key fails closed;
- request uses `response_format.type = 'json_schema'`, `strict = true`, and `provider.require_parameters = true`;
- model preflight rejects non-zero prompt, completion, or request pricing and missing
  `structured_outputs`;
- a 429 maps to `openrouter_rate_limited`;
- a timeout maps to `openrouter_timeout`;
- malformed response content maps to `openrouter_invalid_response`;
- response ID, token counts, model, and latency are returned without logging content.

- [ ] **Step 4: Implement free-only configuration parsing**

Use these server-only environment variables:

```ts
type OpenRouterConfig = {
  apiKey: string;
  activeModel: string;
  allowedModels: string[];
  requestTimeoutMs: number;
};
```

Read:

- `OPENROUTER_API_KEY`;
- `MATCH_OVERVIEW_MODEL`;
- `MATCH_OVERVIEW_ALLOWED_MODELS`, comma-separated;
- `MATCH_OVERVIEW_REQUEST_TIMEOUT_MS`, default `25000`.

Reject the configuration unless every allowlisted slug ends in `:free`, the active slug is a member, and the active slug is not `openrouter/free`. Do not define a paid or random-router fallback.

- [ ] **Step 5: Verify live model metadata before the first write in each isolate**

Before the first chat request for an active slug, GET
`https://openrouter.ai/api/v1/models?supported_parameters=structured_outputs`, find the exact model
ID, and require:

- `pricing.prompt`, `pricing.completion`, and `pricing.request` to be absent or numeric zero;
- `supported_parameters` to contain `structured_outputs`;
- output modalities to contain `text`;
- `expiration_date` to be null or later than the current instant.

Cache only a successful preflight by slug for 15 minutes. A missing model, non-zero price,
incompatible parameters, expired endpoint, or metadata outage fails closed into the
preserve/fallback pipeline before `/chat/completions` is called.

- [ ] **Step 6: Implement the strict chat-completions request**

POST to `https://openrouter.ai/api/v1/chat/completions` with:

```ts
const body = {
  model: config.activeModel,
  messages,
  temperature,
  max_tokens: 4200,
  provider: {
    allow_fallbacks: false,
    require_parameters: true,
  },
  response_format: {
    type: 'json_schema',
    json_schema: {
      name: 'match_overview',
      strict: true,
      schema: repairLocales
        ? buildMatchOverviewRepairSchema(repairLocales)
        : MATCH_OVERVIEW_JSON_SCHEMA,
    },
  },
};
```

Use `AbortSignal.timeout(config.requestTimeoutMs)`. Send `Authorization`, `Content-Type`, `HTTP-Referer: https://winalyze.app`, and `X-Title: WinAlyze Match Overview`. Parse only `choices[0].message.content`; never accept tool calls, reasoning text, or fenced JSON.

- [ ] **Step 7: Run prompt and transport tests**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/prompt.test.ts supabase/functions/_shared/match-overview/__tests__/openrouter.test.ts
deno check supabase/functions/_shared/match-overview/openrouter.ts
```

Expected: all tests pass with the fake transport and zero external requests.

- [ ] **Step 8: Commit the constrained writer**

```powershell
git add supabase/functions/_shared/match-overview/prompt.ts supabase/functions/_shared/match-overview/openrouter.ts supabase/functions/_shared/match-overview/__tests__
git commit -m "feat(match): add free-only overview writer"
```

---

### Task 7: Orchestrate Idempotency, Repair, Fallback, and Atomic Publication

**Files:**

- Create: `supabase/functions/_shared/match-overview/repository.ts`
- Create: `supabase/functions/_shared/match-overview/pipeline.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/pipeline.test.ts`

**Interfaces:**

- Consumes: Tasks 1–6 database RPCs, engine, director, hashes, fallback, validator, and writer.
- Produces: `createMatchOverviewRepository(client)` and `runGenerationJob(job, deps)`.
- Pipeline result:

```ts
type PipelineResult =
  | { status: 'published'; fixtureId: number; generationId: number; mode: 'generated' | 'fallback' }
  | {
      status: 'skipped';
      fixtureId: number;
      reason: 'ineligible' | 'cutoff' | 'unchanged' | 'duplicate' | 'budget';
    }
  | { status: 'preserved'; fixtureId: number; generationId: number; reason: string }
  | { status: 'failed'; fixtureId: number; reason: string };
```

- [ ] **Step 1: Write failing pipeline integration tests with in-memory fakes**

Cover the complete state machine:

```ts
Deno.test('publishes six generated locales in one successful flow', async () => {
  const deps = makeDeps({ writerOutput: validOutput });
  const result = await runGenerationJob(initialJob, deps);

  assertEquals(result.status, 'published');
  assertEquals(result.mode, 'generated');
  assertEquals(deps.repository.insertedLocalizations.length, 6);
  assertEquals(deps.repository.publishCalls, [{ mode: 'generated' }]);
});

Deno.test('preserves a previous generated article when refresh validation fails', async () => {
  const deps = makeDeps({ previous: publishedGeneration, writerOutput: invalidOutput });
  const result = await runGenerationJob(routineJob, deps);

  assertEquals(result.status, 'preserved');
  assertEquals(deps.repository.publishCalls.length, 0);
});
```

Define `initialJob` and `routineJob` as complete `OverviewJob` constants and define
`makeDeps(overrides)` as an in-memory repository/writer clock fixture. It records created
generations, localization batches, provider reservations, publication calls, and archived messages
in arrays so every assertion observes an explicit side effect.

Also cover ineligible context, duplicate job, unchanged generated fingerprint, fallback retry after 24 hours, budget exhaustion, missing secret, 429, outage, invalid JSON, one bad locale repaired, multi-locale repair, repair failure, no previous generation, exact cutoff, and archive-after-terminal-result.

- [ ] **Step 2: Implement the repository boundary**

`repository.ts` is the only module that knows Supabase query syntax. It exposes:

```ts
type QueueMessage = {
  messageId: number;
  readCount: number;
  enqueuedAt: string;
  visibleAt: string;
  job: OverviewJob;
};

type PublishedGeneration = {
  id: number;
  fixtureId: number;
  sourceHash: string;
  narrativePlanId: string;
  narrativePlanHash: string;
  angleKind: EditorialAngleKind;
  narrativeShape: NarrativeShape;
  contentTier: ContentTier;
  scenarioId: string | null;
  contentMode: 'generated' | 'fallback';
  refreshKind: 'initial' | 'routine' | 'final';
  modelSlug: string | null;
  versions: typeof EDITORIAL_VERSIONS;
  dataSnapshotAt: string;
  publishedAt: string;
};

type GenerationRecord = {
  id: number;
  fixtureId: number;
  generationKey: string;
  status: 'processing' | 'validated' | 'published' | 'failed' | 'superseded';
  attemptCount: number;
};

type NewGeneration = {
  fixtureId: number;
  generationKey: string;
  sourceHash: string;
  narrativePlanId: string;
  narrativePlanHash: string;
  angleKind: EditorialAngleKind;
  narrativeShape: NarrativeShape;
  contentTier: ContentTier;
  scenarioId: string | null;
  dataSnapshotAt: string;
  scheduledAt: string;
  refreshKind: 'initial' | 'routine' | 'final';
  modelSlug: string | null;
  versions: typeof EDITORIAL_VERSIONS;
};

type ValidationSummary = Partial<
  Record<OverviewLocale, { status: 'valid' | 'repaired' | 'invalid'; issueCodes: string[] }>
>;

type MatchOverviewRepository = {
  enqueueDue(now: Date, limit: number): Promise<number>;
  readJobs(batchSize: number, visibilitySeconds: number): Promise<QueueMessage[]>;
  archiveJob(messageId: number): Promise<void>;
  getContext(fixtureId: number): Promise<MatchOverviewContext | null>;
  getLatestPublished(fixtureId: number): Promise<PublishedGeneration | null>;
  getByGenerationKey(key: string): Promise<GenerationRecord | null>;
  createGeneration(input: NewGeneration): Promise<GenerationRecord>;
  markFailed(
    id: number,
    input: {
      code: string;
      metadata: ProviderMetadata | null;
      validationSummary: ValidationSummary;
    },
  ): Promise<void>;
  storeValidatedLocalizations(
    id: number,
    output: MatchOverviewWriterOutput,
    metadata: ProviderMetadata | null,
    validationSummary: ValidationSummary,
  ): Promise<void>;
  reserveProviderRequest(id: number, dailyLimit: number): Promise<boolean>;
  publish(id: number, mode: 'generated' | 'fallback'): Promise<void>;
};
```

Every Supabase error is converted to a stable code. Repository logs may include fixture ID, generation ID, hashes, versions, status, latency, token counts, and provider request ID; they must not include prompts, outputs, authorization headers, or secret values.
Invalid raw drafts are never persisted. `validation_summary` stores locale/status/issue-code metadata
only, which supports rejection metrics without retaining untrusted prose.

- [ ] **Step 3: Implement the fingerprint gate and generation record lifecycle**

Within `runGenerationJob`:

1. fetch and parse context;
2. reject work that starts after `kickoff - 30 minutes`;
3. derive verified context events, editorial findings, and the narrative plan;
4. hash normalized source and the narrative plan;
5. compare the latest successful generated publication;
6. skip routine/final work when hashes and all versions/model match and the article is not stale;
7. create a `processing` generation using the full generation key;
8. treat a pre-existing `processing`, `validated`, or `published` key as a duplicate;
9. allow a new daily retry cycle only when the latest publication is fallback or the previous terminal attempt failed at least 24 hours earlier.

The generation key always includes the spec-required identity. A retry cycle adds an ISO UTC date only for fallback/failed recovery; successful unchanged generated content remains deduplicated without a date bucket.

- [ ] **Step 4: Implement provider, repair, and publication decisions**

Before each external request call `reserveProviderRequest`. Permit at most:

- one initial all-locale request;
- one repair request containing every locale identified by the validator.

Pass the same immutable `NarrativePlan` to initial generation, validation, repair, and fallback.
Name the first response `initialResponse`, retain its validator issues as
`initialValidationIssues`, and name the optional second response `repairedResponse`. Merge repaired
locale objects into the original set and revalidate the complete six-locale output. Then:

```ts
if (validation.ok) {
  const providerMetadata = repairedResponse
    ? {
        requestId: repairedResponse.metadata.requestId,
        model: repairedResponse.metadata.model,
        promptTokens:
          (initialResponse.metadata.promptTokens ?? 0) +
          (repairedResponse.metadata.promptTokens ?? 0),
        completionTokens:
          (initialResponse.metadata.completionTokens ?? 0) +
          (repairedResponse.metadata.completionTokens ?? 0),
        latencyMs: initialResponse.metadata.latencyMs + repairedResponse.metadata.latencyMs,
      }
    : initialResponse.metadata;
  const repairedLocales = new Set(
    repairedResponse?.output.localizations.map(({ locale }) => locale),
  );
  const validationSummary = Object.fromEntries(
    validation.value.localizations.map(({ locale }) => [
      locale,
      {
        status: repairedLocales.has(locale) ? ('repaired' as const) : ('valid' as const),
        issueCodes: initialValidationIssues
          .filter((issue) => issue.locale === locale)
          .map((issue) => issue.code),
      },
    ]),
  );
  await repository.storeValidatedLocalizations(
    generation.id,
    validation.value,
    providerMetadata,
    validationSummary,
  );
  await repository.publish(generation.id, 'generated');
}
```

On exhausted failure:

- if a previous published generation exists, mark the new row failed and leave the previous row untouched;
- otherwise build, validate, store, and atomically publish the deterministic fallback;
- if the plan has no admitted team or matchup finding, mark failed and let the app render the
  controlled limited-evidence state.

Budget exhaustion, missing OpenRouter config, or unavailable approved model follows the same preserve/fallback path without a paid call.

- [ ] **Step 5: Run the full pipeline suite**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/pipeline.test.ts
deno check supabase/functions/_shared/match-overview/pipeline.ts
```

Expected: all state transitions pass, every terminal queue result is archivable, and no failure removes a prior publication.

- [ ] **Step 6: Commit the generation pipeline**

```powershell
git add supabase/functions/_shared/match-overview/repository.ts supabase/functions/_shared/match-overview/pipeline.ts supabase/functions/_shared/match-overview/__tests__/pipeline.test.ts
git commit -m "feat(match): orchestrate overview publication"
```

---

### Task 8: Expose the Private Batch Worker and Deployment Contract

**Files:**

- Create: `supabase/functions/generate-match-overviews/index.ts`
- Create: `supabase/functions/generate-match-overviews/deno.json`
- Create: `supabase/functions/_shared/match-overview/__tests__/worker.test.ts`
- Modify: `supabase/config.toml`
- Modify: `supabase/README.md`

**Interfaces:**

- Consumes: `runGenerationJob`, queue repository methods, Supabase service credentials, and the custom worker token.
- Produces: a POST-only Edge endpoint returning safe batch counters.

- [ ] **Step 1: Write failing HTTP handler tests**

Factor the handler as `createHandler(deps)` and test:

- `OPTIONS` returns CORS preflight;
- non-POST returns 405;
- absent or incorrect `x-match-overview-worker-token` returns 401 before repository access;
- valid invocation enqueues due fixtures, reads at most five messages, processes each independently, archives terminal messages, and returns aggregate counters;
- unexpected per-message failure remains unarchived for visibility-timeout retry;
- response and logs never contain prompts, article text, API keys, or worker tokens.

Expected JSON:

```json
{
  "queued": 4,
  "read": 4,
  "published": 2,
  "preserved": 1,
  "skipped": 1,
  "failed": 0
}
```

- [ ] **Step 2: Implement constant-time worker authentication**

Require `MATCH_OVERVIEW_WORKER_TOKEN` and compare UTF-8 byte arrays with a constant-time loop. Reject tokens of different lengths. Do not accept the app’s anon JWT as authorization for generation.

- [ ] **Step 3: Implement bounded batch processing**

Read:

- `MATCH_OVERVIEW_BATCH_SIZE`, default `5`, clamp `1..10`;
- `MATCH_OVERVIEW_QUEUE_VISIBILITY_SECONDS`, default `180`, clamp `30..300`;
- `MATCH_OVERVIEW_DAILY_REQUEST_BUDGET`, default `900`, clamp `1..999`.

On every invocation:

1. call `enqueueDue(new Date(), 100)`;
2. read one bounded queue batch;
3. process sequentially so provider demand remains predictable;
4. archive `published`, `preserved`, `skipped`, and terminal `failed` results;
5. leave unexpected infrastructure exceptions unarchived;
6. return only counters and elapsed milliseconds.

- [ ] **Step 4: Configure the local Edge Function**

Create `supabase/functions/generate-match-overviews/deno.json`:

```json
{
  "imports": {
    "@shared/": "../_shared/"
  }
}
```

Add:

```toml
[functions.generate-match-overviews]
verify_jwt = false
```

JWT verification is disabled only because the function uses its own non-public worker token. The handler must still reject every unauthenticated request.

- [ ] **Step 5: Document exact local and hosted secret setup**

Add to `supabase/README.md`:

```powershell
npx supabase functions serve generate-match-overviews --env-file supabase/.env.match-overview.local
```

Local env names:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
OPENROUTER_API_KEY
MATCH_OVERVIEW_WORKER_TOKEN
MATCH_OVERVIEW_MODEL
MATCH_OVERVIEW_ALLOWED_MODELS
MATCH_OVERVIEW_DAILY_REQUEST_BUDGET
MATCH_OVERVIEW_BATCH_SIZE
MATCH_OVERVIEW_QUEUE_VISIBILITY_SECONDS
MATCH_OVERVIEW_REQUEST_TIMEOUT_MS
```

Hosted secrets command:

```powershell
npx supabase secrets set OPENROUTER_API_KEY="$env:OPENROUTER_API_KEY" MATCH_OVERVIEW_WORKER_TOKEN="$env:MATCH_OVERVIEW_WORKER_TOKEN" MATCH_OVERVIEW_MODEL="$env:MATCH_OVERVIEW_MODEL" MATCH_OVERVIEW_ALLOWED_MODELS="$env:MATCH_OVERVIEW_ALLOWED_MODELS" MATCH_OVERVIEW_DAILY_REQUEST_BUDGET="900"
```

In the hosted Supabase Vault UI, create `match_overview_worker_url` by copying the deployed
`generate-match-overviews` invocation URL from the Edge Functions dashboard. Create
`match_overview_worker_token` with the exact same secret already supplied as
`MATCH_OVERVIEW_WORKER_TOKEN`. The token is supplied through the password manager and is never
written to the repository or shell history.

State explicitly that the token text must never be committed and that OpenRouter auto-recharge must remain disabled.

- [ ] **Step 6: Run worker tests and local smoke checks**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/worker.test.ts
deno check supabase/functions/generate-match-overviews/index.ts
npx supabase functions serve generate-match-overviews --env-file supabase/.env.match-overview.local
```

In a second terminal, call once without the token and once with it. Expected: first request is 401; second is 200 with safe counters.

- [ ] **Step 7: Commit the private worker and runbook**

```powershell
git add supabase/functions/generate-match-overviews supabase/functions/_shared/match-overview/__tests__/worker.test.ts supabase/config.toml supabase/README.md
git commit -m "feat(match): add overview generation worker"
```

---

### Task 9: Add the Mobile Published-Overview Read Contract

**Files:**

- Create: `src/modules/match/upcoming/overview/types/index.ts`
- Create: `src/modules/match/upcoming/overview/services/schemas.ts`
- Create: `src/modules/match/upcoming/overview/services/queryKeys.ts`
- Create: `src/modules/match/upcoming/overview/services/getMatchOverview.ts`
- Create: `src/modules/match/upcoming/overview/hooks/useMatchOverview.ts`
- Create: `src/modules/match/upcoming/overview/__tests__/getMatchOverview.test.ts`
- Create: `src/modules/match/upcoming/overview/__tests__/useMatchOverview.test.tsx`

**Interfaces:**

- Consumes: `get_match_overview(p_fixture_id,p_locale)` and `getLocale()`.
- Produces: `getMatchOverview(params): Promise<PublishedMatchOverview | null>` and `useMatchOverview(fixtureId, enabled?)`.

- [ ] **Step 1: Write failing service tests**

Mock `SupabaseClientType.rpc` and assert:

```ts
it('requests exactly one fixture localization through the public RPC', async () => {
  const client = makeClient({ data: [validRpcRow], error: null });

  const result = await getMatchOverview({ fixtureId: 42, locale: 'pt', client });

  expect(client.rpc).toHaveBeenCalledWith('get_match_overview', {
    p_fixture_id: 42,
    p_locale: 'pt',
  });
  expect(result?.locale).toBe('pt');
});
```

Define `validRpcRow` with all required snake-case fields and three valid section objects. Define
`makeClient(response)` as a typed test double whose `rpc` Jest mock resolves the supplied
`{ data, error }` response.

Cover invalid fixture ID, unsupported locale normalization, no rows returning `null`, Supabase error mapping, unexpected extra fields, invalid target tab, and partial section objects.

- [ ] **Step 2: Define mobile domain types and strict Zod schemas**

Use:

```ts
export type OverviewTargetTab = 'compare' | 'analysis' | 'headtohead' | 'officials' | 'duels';

export type OverviewSection = {
  heading: string;
  body: string;
  evidenceIds: string[];
  targetTab: OverviewTargetTab | null;
};

export type PublishedMatchOverview = {
  fixtureId: number;
  locale: 'it' | 'en' | 'es' | 'fr' | 'de' | 'pt';
  contentMode: 'generated' | 'fallback';
  dataSnapshotAt: string;
  headline: string;
  lead: string;
  openingEvidenceIds: string[];
  home: OverviewSection | null;
  away: OverviewSection | null;
  matchup: OverviewSection | null;
};
```

The parser is `.strict()` and converts RPC snake_case only in `schemas.ts`.

- [ ] **Step 3: Implement the RPC service**

Reject non-positive integer IDs before network access. Normalize locale to a supported language code, falling back to `en` only when the app locale is unsupported. Call only `get_match_overview`; do not query tables directly. Parse the first row and return `null` for an empty array.

- [ ] **Step 4: Write and implement hook behavior**

Test query key, disabled state, selected locale, and stable cache:

```ts
export const overviewQueryKeys = {
  detail: (fixtureId: number, locale: OverviewLocale) =>
    ['match', 'prematch', 'overview', fixtureId, locale] as const,
};
```

`useMatchOverview` uses `staleTime: 15 * 60 * 1000`, `gcTime: 60 * 60 * 1000`, `retry: 1`, and `refetchOnWindowFocus: true`. The hook never invokes an Edge Function.

- [ ] **Step 5: Run the focused mobile data tests**

Run:

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/overview/__tests__/getMatchOverview.test.ts src/modules/match/upcoming/overview/__tests__/useMatchOverview.test.tsx
```

Expected: both suites pass.

- [ ] **Step 6: Commit the read contract**

```powershell
git add src/modules/match/upcoming/overview/types src/modules/match/upcoming/overview/services src/modules/match/upcoming/overview/hooks src/modules/match/upcoming/overview/__tests__/getMatchOverview.test.ts src/modules/match/upcoming/overview/__tests__/useMatchOverview.test.tsx
git commit -m "feat(match): read published overview articles"
```

---

### Task 10: Render “Two Teams, Then the Match”

**Files:**

- Create: `src/modules/match/upcoming/overview/components/OverviewArticle.tsx`
- Create: `src/modules/match/upcoming/overview/components/LoadingState.tsx`
- Create: `src/modules/match/upcoming/overview/screens/MatchOverviewScreen.tsx`
- Create: `src/modules/match/upcoming/overview/i18n/register.ts`
- Create: `src/modules/match/upcoming/overview/i18n/it.json`
- Create: `src/modules/match/upcoming/overview/i18n/en.json`
- Create: `src/modules/match/upcoming/overview/i18n/es.json`
- Create: `src/modules/match/upcoming/overview/i18n/fr.json`
- Create: `src/modules/match/upcoming/overview/i18n/de.json`
- Create: `src/modules/match/upcoming/overview/i18n/pt.json`
- Create: `src/modules/match/upcoming/overview/index.ts`
- Create: `src/modules/match/upcoming/overview/__tests__/OverviewArticle.test.tsx`
- Create: `src/modules/match/upcoming/overview/__tests__/MatchOverviewScreen.test.tsx`
- Create: `src/modules/match/upcoming/overview/__tests__/i18n.test.ts`

**Interfaces:**

- Consumes: `PublishedMatchOverview`, `useMatchOverview`, and `onNavigate(targetTab)`.
- Produces: `OverviewArticle`, `MatchOverviewScreen`, and a complete `match.prematch.overview` i18n namespace.

- [ ] **Step 1: Write failing article-rendering tests**

Render a complete article and assert:

- eyebrow, headline, lead, home, away, matchup, freshness, and disclosure are visible;
- no raw evidence ID is visible;
- each section link calls `onNavigate` with its own target;
- a null section is omitted without an empty card;
- accessibility headings and button labels are present;
- the component itself does not format or display `dataSnapshotAt`.

```tsx
fireEvent.press(getByTestId('match.overview.home.evidence-link'));
expect(onNavigate).toHaveBeenCalledWith('analysis');
```

- [ ] **Step 2: Implement an article-first presentation**

Use one `ScrollView` and typographic hierarchy rather than statistical cards:

```tsx
<ScrollView
  contentContainerStyle={styles.content}
  showsVerticalScrollIndicator={false}
  testID="screen.match.overview.article"
>
  <Text style={styles.eyebrow}>{mo('eyebrow')}</Text>
  <Text accessibilityRole="header" style={styles.headline}>
    {article.headline}
  </Text>
  <Text style={styles.lead}>{article.lead}</Text>
  <OverviewSection scope="home" section={article.home} onNavigate={onNavigate} />
  <OverviewSection scope="away" section={article.away} onNavigate={onNavigate} />
  <OverviewSection scope="matchup" section={article.matchup} onNavigate={onNavigate} />
  <Text style={styles.freshness}>{mo('freshness')}</Text>
  <Text style={styles.disclosure}>{mo('disclosure')}</Text>
</ScrollView>
```

Use existing theme tokens: transparent background, `theme.spacing.lg` horizontal padding, `theme.textVariants.heading`/`body`, `textPrimary`, `textSecondary`, `textMuted`, and a hairline section divider. Do not add charts, badges with values, timestamps, or word counts.

- [ ] **Step 3: Add complete static UI translations**

Use these exact dictionaries:

`it.json`:

```json
{
  "eyebrow": "La partita in breve",
  "freshness": "Panoramica basata sui dati più recenti disponibili.",
  "disclosure": "Testo prodotto automaticamente a partire dai dati WinAlyze.",
  "loading": "Preparazione della panoramica…",
  "disabled": "Panoramica temporaneamente non disponibile",
  "error": {
    "title": "Non è stato possibile caricare la panoramica",
    "retry": "Riprova"
  },
  "limited": {
    "title": "Panoramica in preparazione",
    "body": "I dati disponibili non permettono ancora una sintesi affidabile. Puoi comunque approfondire la partita nelle altre sezioni."
  },
  "evidenceLink": {
    "compare": "Approfondisci in Confronta",
    "analysis": "Approfondisci in Analisi",
    "headtohead": "Approfondisci in Testa a testa",
    "officials": "Approfondisci in Formazioni",
    "duels": "Approfondisci in Duelli"
  }
}
```

`en.json`:

```json
{
  "eyebrow": "The match in brief",
  "freshness": "Overview based on the latest available data.",
  "disclosure": "Text produced automatically from WinAlyze data.",
  "loading": "Preparing the overview…",
  "disabled": "Overview temporarily unavailable",
  "error": {
    "title": "The overview could not be loaded",
    "retry": "Try again"
  },
  "limited": {
    "title": "Overview in preparation",
    "body": "The available data does not yet support a reliable summary. You can still explore the match in the other sections."
  },
  "evidenceLink": {
    "compare": "Explore in Compare",
    "analysis": "Explore in Analysis",
    "headtohead": "Explore in Head-to-head",
    "officials": "Explore in Lineups",
    "duels": "Explore in Duels"
  }
}
```

`es.json`:

```json
{
  "eyebrow": "El partido en breve",
  "freshness": "Panorama basado en los datos más recientes disponibles.",
  "disclosure": "Texto producido automáticamente a partir de los datos de WinAlyze.",
  "loading": "Preparando el panorama…",
  "disabled": "Panorama temporalmente no disponible",
  "error": {
    "title": "No se pudo cargar el panorama",
    "retry": "Reintentar"
  },
  "limited": {
    "title": "Panorama en preparación",
    "body": "Los datos disponibles todavía no permiten una síntesis fiable. Puedes profundizar en el partido desde las otras secciones."
  },
  "evidenceLink": {
    "compare": "Profundiza en Comparar",
    "analysis": "Profundiza en Análisis",
    "headtohead": "Profundiza en Cara a cara",
    "officials": "Profundiza en Alineaciones",
    "duels": "Profundiza en Duelos"
  }
}
```

`fr.json`:

```json
{
  "eyebrow": "Le match en bref",
  "freshness": "Synthèse fondée sur les données disponibles les plus récentes.",
  "disclosure": "Texte produit automatiquement à partir des données WinAlyze.",
  "loading": "Préparation de la synthèse…",
  "disabled": "Synthèse temporairement indisponible",
  "error": {
    "title": "Impossible de charger la synthèse",
    "retry": "Réessayer"
  },
  "limited": {
    "title": "Synthèse en préparation",
    "body": "Les données disponibles ne permettent pas encore une synthèse fiable. Vous pouvez néanmoins approfondir le match dans les autres rubriques."
  },
  "evidenceLink": {
    "compare": "Approfondir dans Comparer",
    "analysis": "Approfondir dans Analyse",
    "headtohead": "Approfondir dans Face-à-face",
    "officials": "Approfondir dans Compositions",
    "duels": "Approfondir dans Duels"
  }
}
```

`de.json`:

```json
{
  "eyebrow": "Das Spiel im Überblick",
  "freshness": "Überblick auf Grundlage der neuesten verfügbaren Daten.",
  "disclosure": "Automatisch aus WinAlyze-Daten erstellter Text.",
  "loading": "Überblick wird vorbereitet…",
  "disabled": "Überblick vorübergehend nicht verfügbar",
  "error": {
    "title": "Der Überblick konnte nicht geladen werden",
    "retry": "Erneut versuchen"
  },
  "limited": {
    "title": "Überblick in Vorbereitung",
    "body": "Die verfügbaren Daten reichen noch nicht für eine verlässliche Zusammenfassung. In den anderen Bereichen lässt sich das Spiel dennoch vertiefen."
  },
  "evidenceLink": {
    "compare": "Weiter zu Vergleich",
    "analysis": "Weiter zu Analyse",
    "headtohead": "Weiter zu Direkter Vergleich",
    "officials": "Weiter zu Aufstellungen",
    "duels": "Weiter zu Duelle"
  }
}
```

`pt.json`:

```json
{
  "eyebrow": "O jogo em resumo",
  "freshness": "Panorama baseado nos dados mais recentes disponíveis.",
  "disclosure": "Texto produzido automaticamente a partir dos dados WinAlyze.",
  "loading": "A preparar o panorama…",
  "disabled": "Panorama temporariamente indisponível",
  "error": {
    "title": "Não foi possível carregar o panorama",
    "retry": "Tentar novamente"
  },
  "limited": {
    "title": "Panorama em preparação",
    "body": "Os dados disponíveis ainda não permitem uma síntese fiável. Pode aprofundar o jogo nas outras secções."
  },
  "evidenceLink": {
    "compare": "Aprofundar em Comparar",
    "analysis": "Aprofundar em Análise",
    "headtohead": "Aprofundar em Confronto direto",
    "officials": "Aprofundar em Escalações",
    "duels": "Aprofundar em Duelos"
  }
}
```

`register.ts` imports all six files and registers them exactly once:

```ts
import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const MATCH_OVERVIEW_I18N_NAMESPACE = 'match.prematch.overview';

const bundles = { it, en, es, fr, de, pt } as const;
let registered = false;

export function registerMatchOverviewI18n() {
  if (registered) return;
  void t('common.vs');
  for (const [locale, bundle] of Object.entries(bundles)) {
    i18next.addResourceBundle(locale, MATCH_OVERVIEW_I18N_NAMESPACE, bundle, true, true);
  }
  registered = true;
}

export function mo(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerMatchOverviewI18n();
  return t(key, fallback, {
    ns: MATCH_OVERVIEW_I18N_NAMESPACE,
    ...(params ?? {}),
  });
}
```

The i18n test imports every JSON file, recursively compares key paths, registers all six bundles, changes language, and verifies each translated value differs from its key.

- [ ] **Step 4: Write failing screen-state and analytics tests**

Cover:

- feature disabled;
- initial loading skeleton;
- read error with retry;
- no published row as controlled limited-evidence state;
- generated article;
- fallback article;
- `Match.PreMatch.Overview.Opened`;
- `Match.PreMatch.Overview.Rendered` with `availability`, `contentMode`, and `freshnessBand`;
- `Match.PreMatch.Overview.Evidence.Pressed` with fixture ID, scope, and target tab.

- [ ] **Step 5: Implement screen orchestration**

`MatchOverviewScreen` accepts:

```ts
type MatchOverviewScreenProps = {
  fixtureId: number;
  onNavigate: (target: OverviewTargetTab) => void;
};
```

Register i18n, read the overview flag, call `useMatchOverview(fixtureId, enabled)`, and render `QueryState`. A missing publication is not a network error. The retry action calls query `refetch`; it never calls the worker.

Derive the analytics-only `freshnessBand` from `dataSnapshotAt`: `current` through six hours,
`recent` through 24 hours, and `stale` afterwards. Do not render the age or send article text,
headline, team names, or evidence prose to analytics.

- [ ] **Step 6: Run all overview presentation tests**

Run:

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/overview/__tests__/OverviewArticle.test.tsx src/modules/match/upcoming/overview/__tests__/MatchOverviewScreen.test.tsx src/modules/match/upcoming/overview/__tests__/i18n.test.ts
```

Expected: all tests pass in each state.

- [ ] **Step 7: Commit the article surface**

```powershell
git add src/modules/match/upcoming/overview/components src/modules/match/upcoming/overview/screens src/modules/match/upcoming/overview/i18n src/modules/match/upcoming/overview/index.ts src/modules/match/upcoming/overview/__tests__
git commit -m "feat(match): render editorial overview article"
```

---

### Task 11: Make Overview the Flagged First Match Tab

**Files:**

- Create: `app/match/[id]/(tabs)/overview.tsx`
- Create: `app/match/[id]/(tabs)/__tests__/upcoming-overview-navigation.test.tsx`
- Modify: `app/match/[id]/(tabs)/_layout.tsx`
- Modify: `app/match/[id]/index.tsx`
- Modify: `src/core/flags/index.ts`
- Modify: `src/core/i18n/index.ts`

**Interfaces:**

- Consumes: completed `headtohead` route prerequisite and `MatchOverviewScreen`.
- Produces: canonical overview route, contextual tab navigation, ordered upcoming navigator, and overview-first redirect.

- [ ] **Step 1: Write failing navigation tests**

Mock `useMatchContext`, flags, and Expo Router. Assert:

```ts
expect(upcomingTabNames).toEqual([
  'overview',
  'compare',
  'analysis',
  'headtohead',
  'officials',
  'duels',
]);
```

In the navigator mock, have `TopTabs.Screen` push each rendered `name` prop into
`upcomingTabNames`; clear the array in `beforeEach`. This observes the real JSX order without
exporting production-only test helpers.

Also assert:

- completed-match tab order is unchanged;
- overview is absent and index redirects to `/match/42/compare` when its flag is off;
- overview is present and index redirects to `/match/42/overview` when its flag is on;
- `returnTo` is preserved;
- contextual targets map to canonical route names.

- [ ] **Step 2: Add the default-off feature flag**

```ts
export function isMatchPreMatchOverviewEnabled(): boolean {
  return isFeatureEnabled('match_prematch_overview', false);
}
```

The global and per-feature kill switches continue to apply through `isFeatureEnabled`.

- [ ] **Step 3: Add the thin tab route**

Implement:

```tsx
export default function MatchOverviewTab() {
  const match = useMatchContext();
  const fixtureId = Number(match?.matchData?.id);

  const onNavigate = useCallback(
    (target: OverviewTargetTab) => {
      if (!Number.isFinite(fixtureId)) return;
      router.push(`/match/${fixtureId}/${target}`);
    },
    [fixtureId],
  );

  return (
    <MatchTabFrame>
      {Number.isFinite(fixtureId) ? (
        <MatchOverviewScreen fixtureId={fixtureId} onNavigate={onNavigate} />
      ) : (
        <AppEmptyState
          title={t('match.prematch.marketPicker.matchUnavailable', 'Partita non disponibile')}
        />
      )}
    </MatchTabFrame>
  );
}
```

Keep route logic thin; data fetching and rendering remain in the module.

- [ ] **Step 4: Reorder upcoming tabs without touching completed tabs**

When overview is enabled, render these `TopTabs.Screen` entries in order:

1. `overview`
2. `compare`
3. `analysis`
4. `headtohead`
5. `officials`
6. `duels`

Use test IDs `tab.match.overview`, `tab.match.compare`, `tab.match.analysis`,
`tab.match.headtohead`, `tab.match.officials`, and `tab.match.combinedFormations`.

Add `match.tabs.overview` and `match.tabs.headtohead` to all six core locale resources:

| Locale | `match.tabs.overview` | `match.tabs.headtohead` |
| ------ | --------------------- | ----------------------- |
| it     | Panoramica            | Testa a testa           |
| en     | Overview              | Head-to-head            |
| es     | Panorama              | Cara a cara             |
| fr     | Synthèse              | Face-à-face             |
| de     | Überblick             | Direkter Vergleich      |
| pt     | Panorama              | Confronto direto        |

- [ ] **Step 5: Update the initial redirect**

For non-finished matches:

```ts
const target = isMatchPreMatchOverviewEnabled() ? 'overview' : 'compare';
return <Redirect href={`/match/${matchId}/${target}${suffix}`} />;
```

Finished matches continue to redirect to `events`.

- [ ] **Step 6: Run route, layout, and existing standalone-route tests**

Run:

```powershell
npx jest --config jest.config.cjs --runInBand --runTestsByPath "app/match/[id]/(tabs)/__tests__/upcoming-overview-navigation.test.tsx" "app/match/upcoming/[id]/__tests__/standalone.route.test.tsx"
npm run typecheck
```

Expected: approved order and redirects pass; existing upcoming standalone routes remain green.

- [ ] **Step 7: Commit navigation integration**

```powershell
git add "app/match/[id]/(tabs)/overview.tsx" "app/match/[id]/(tabs)/_layout.tsx" "app/match/[id]/(tabs)/__tests__/upcoming-overview-navigation.test.tsx" "app/match/[id]/index.tsx" src/core/flags/index.ts src/core/i18n/index.ts
git commit -m "feat(match): make overview the first prematch tab"
```

---

### Task 12: Register Verification, Evaluate a Free Model, and Gate Release

**Files:**

- Create: `supabase/functions/_shared/match-overview/__tests__/fixtures/editorial-corpus.ts`
- Create: `supabase/functions/_shared/match-overview/similarity.ts`
- Create: `supabase/functions/_shared/match-overview/__tests__/similarity.test.ts`
- Create: `supabase/functions/_shared/match-overview/evaluate.ts`
- Create: `docs/match-overview-release-runbook.md`
- Modify: `scripts/module-runner.js`
- Modify: `src/types/supabase.ts`
- Modify: `supabase/README.md`

**Interfaces:**

- Consumes: all previous tasks.
- Produces: `npm run module:verify -- match-upcoming-overview`, local database type parity, a repeatable model-promotion report, and a release/rollback checklist.

- [ ] **Step 1: Add the overview module to focused verification**

Register:

```js
'match-upcoming-overview': {
  eslint: { args: ['src/modules/match/upcoming/overview/**/*.{ts,tsx}'] },
  typecheck: generatedTypecheck(
    [
      'src/modules/match/upcoming/overview/**/*',
      'src/core/analytics/**/*',
      'src/core/flags/**/*',
      'src/core/i18n/**/*',
      'src/core/supabase/**/*',
      'src/core/theme/**/*',
      'src/shared/**/*',
      'src/types/**/*.d.ts',
    ],
    {
      exclude: ['app/**'],
      compilerOptions: EXACT_OPTIONAL_BASE_URL_COMPILER_OPTIONS,
    },
  ),
  jest: jestTask({
    scope: 'src/modules/match/upcoming/overview',
    testPathPattern: 'src/modules/match/upcoming/overview/__tests__',
  }),
},
```

- [ ] **Step 2: Regenerate Supabase types from the migrated schema**

With the linked project already migrated:

```powershell
npm run supabase:types
npm run verify:supabase-types
```

Verify that `Database['public']['Functions']['get_match_overview']` has `p_fixture_id` and
`p_locale`, and that mobile code no longer needs an untyped RPC cast. `src/types/supabase.d.ts` is
the existing modular-typecheck stub and remains unchanged.

- [ ] **Step 3: Create the fixed fourteen-scenario editorial corpus**

Define exact corpus IDs:

```ts
export const EDITORIAL_CORPUS = [
  'divergent-form',
  'convergent-form',
  'recent-reversal',
  'home-away-tension',
  'opposed-identities',
  'shared-fragility',
  'material-absence-disruption',
  'genuine-uncertainty',
  'fixture-congestion',
  'lineup-uncertainty',
  'first-matchday',
  'cup-fixture',
  'limited-evidence',
  'no-head-to-head',
] as const;
```

Each scenario supplies a complete normalized context and expected verified-event IDs, admitted claim
IDs, angle, shape, content tier, qualitative bands, and optional scenario kind. Tests run engine,
director, fallback, and validator across all six locales. Every initial angle must be expected by at
least one scenario. Keep expected prose only for approved fallback regression samples; generated
prose is evaluated by rules, similarity diagnostics, and human scoring, not snapshot equality.

- [ ] **Step 4: Write failing corpus-similarity tests**

In `similarity.test.ts`, create localized articles proving that:

- translated equivalents are compared only within their own locale;
- replacing team names does not hide a copied template;
- three-gram Jaccard overlap above `0.72` raises `three_gram_overlap`;
- identical first six normalized non-entity lead words raise `repeated_opening`;
- identical structural fingerprints across different angles and shapes raise
  `identical_structure`;
- shared football vocabulary alone stays below the threshold;
- genuinely different structures produce no alert.

- [ ] **Step 5: Run the similarity test and observe the missing module**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/similarity.test.ts
```

Expected: FAIL because `similarity.ts` does not exist.

- [ ] **Step 6: Implement corpus-similarity diagnostics**

Create `similarity.ts` with:

```ts
export type SimilarityAlert = {
  locale: OverviewLocale;
  firstScenario: string;
  secondScenario: string;
  kind: 'three_gram_overlap' | 'repeated_opening' | 'identical_structure';
  score: number;
};

export function evaluateCorpusSimilarity(
  articles: Array<{
    scenario: string;
    angle: EditorialAngleKind;
    shape: NarrativeShape;
    teamNames: string[];
    overview: LocalizedOverview;
  }>,
): SimilarityAlert[];
```

Normalize Unicode case and punctuation after replacing each exact authorized team name with a stable
`<team>` placeholder, then:

- calculate word three-gram Jaccard similarity for different scenarios in the same locale and alert
  above `0.72`;
- alert when the first six normalized non-entity words of two leads are identical;
- create a structure fingerprint from paragraph count, sentence count per block, opening connector,
  and closing connector, and alert on identical fingerprints only when the two plans use different
  angles and shapes.

- [ ] **Step 7: Run the similarity test**

Run:

```powershell
deno test supabase/functions/_shared/match-overview/__tests__/similarity.test.ts
```

Expected: all similarity cases pass without network or filesystem access.

- [ ] **Step 8: Implement an explicit live model evaluator**

`evaluate.ts` must refuse network unless `MATCH_OVERVIEW_EVAL_ALLOW_NETWORK=true`. It:

1. loads the corpus;
2. calls one candidate slug at a time;
3. validates every output;
4. writes no raw prompt or completion to logs;
5. writes reviewable completions under the gitignored `.tmp/match-overview-eval/` directory, using
   one UTC-timestamped directory per run and one sanitized model-slug JSON file per candidate;
6. prints JSON Lines with scenario, model, validation categories, repair need, latency, tokens, and
   selected angle, content tier, scenario kind, similarity alerts, and local review-file path;
7. exits non-zero on any schema, exact-quantity, qualitative-band, scenario, claim, evidence, entity,
   locale, prohibited-language, or corpus-similarity violation.

Sanitize the review filename by replacing `/`, `:`, and every non-alphanumeric separator in the
model slug with `_`; keep the unsanitized slug inside the JSON metadata.

Run candidates currently returned by the official Models API only when they:

- end in `:free`;
- report zero prompt and completion pricing;
- advertise `structured_outputs`;
- have no announced expiration before the rollout window.

Initial candidates discovered on 2026-07-28 are:

- `google/gemma-4-26b-a4b-it:free`
- `nvidia/nemotron-3-super-120b-a12b:free`
- `nvidia/nemotron-nano-9b-v2:free`
- `openai/gpt-oss-20b:free`

Re-query `https://openrouter.ai/api/v1/models?supported_parameters=structured_outputs&sort=pricing-low-to-high` immediately before evaluation because free availability is not stable.

- [ ] **Step 9: Apply the model promotion gate**

For each candidate run:

```powershell
$env:MATCH_OVERVIEW_EVAL_ALLOW_NETWORK='true'
$candidates = @(
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'nvidia/nemotron-nano-9b-v2:free',
  'openai/gpt-oss-20b:free'
)
foreach ($candidate in $candidates) {
  $env:MATCH_OVERVIEW_MODEL = $candidate
  deno run --allow-env --allow-net --allow-write=.tmp/match-overview-eval supabase/functions/_shared/match-overview/evaluate.ts
  if ($LASTEXITCODE -ne 0) {
    Write-Error "Editorial evaluation failed for $candidate"
  }
}
```

A candidate can be promoted only if:

- every scenario returns all six locales;
- automated validation is clean before or after at most one targeted repair;
- the same angle, scenario, claim set, and qualitative bands are preserved across all locales;
- no corpus pair triggers a similarity alert;
- no paid charge appears in OpenRouter usage;
- two human reviewers give every locale at least 4/5 for naturalness, factual fidelity, usefulness,
  critical tension, restraint, distinctiveness, and proportionality to the available evidence;
- no locale receives more than one cliché or awkward-literal-translation flag across the corpus.

Select the candidate with the lowest invalid/repair rate; use median latency as the tie-breaker. Store only that winner in `MATCH_OVERVIEW_MODEL`. Other passing slugs may remain in `MATCH_OVERVIEW_ALLOWED_MODELS`, but the worker never switches to them automatically.

- [ ] **Step 10: Write the shadow-release and rollback runbook**

`docs/match-overview-release-runbook.md` contains these gates:

1. deploy migrations and Edge Function with the Expo flag off;
2. verify OpenRouter auto-recharge is off and API-key spending guardrail is set;
3. confirm Vault/Edge secrets and cron health;
4. run shadow generation on real fixtures without app visibility;
5. review all locales and observe availability, fallback, rejection, latency, token, request-budget,
   balance movement, angle distribution, content-tier distribution, scenario usage, and similarity
   alerts;
6. enable the flag internally;
7. expand gradually only after healthy metrics;
8. roll back instantly by disabling `feature:match_prematch_overview:enabled`;
9. stop generation by unscheduling `match-overview-worker` or removing the active model secret;
10. preserve published rows during rollback.

Include diagnostic SQL that reads generation counts by status/content mode/model, per-locale
validation issue codes, request-budget utilization, queue-to-publication delay, fallback usage, and
article age at kickoff without selecting article bodies. Similarity calculation runs in the private
evaluation/shadow pipeline; production analytics store only alert metadata and never article text.
Add a monthly operational check for
OpenRouter pricing/limit terms, free-model availability, API-key guardrails, balance movement, and
the possible 365-day unused-credit expiry described in the approved specification.

- [ ] **Step 11: Run complete verification**

Run:

```powershell
npx supabase db reset
npx supabase test db supabase/tests/database/match_overview_storage.test.sql
npx supabase test db supabase/tests/database/match_overview_queue.test.sql
deno test supabase/functions/_shared/match-overview/__tests__
npm run module:verify -- match-upcoming-overview
npm run lint
npm run typecheck
npm test -- --runInBand
npm run verify:supabase-types
git diff --check
```

Expected: every command exits zero. Live model evaluation is a separate intentional release gate and is not part of ordinary CI.

- [ ] **Step 12: Commit verification and release controls**

```powershell
git add scripts/module-runner.js src/types/supabase.ts supabase/functions/_shared/match-overview/__tests__/fixtures supabase/functions/_shared/match-overview/__tests__/similarity.test.ts supabase/functions/_shared/match-overview/similarity.ts supabase/functions/_shared/match-overview/evaluate.ts docs/match-overview-release-runbook.md supabase/README.md
git commit -m "chore(match): gate overview editorial rollout"
```

## Final Acceptance Checklist

- [ ] `Panoramica` is first and default only for upcoming matches while its feature flag is enabled.
- [ ] Completed-match routes and tab order are unchanged.
- [ ] Every published generation has exactly six valid localizations.
- [ ] No app path can invoke the writer or mutate overview storage.
- [ ] The active model is a specifically evaluated allowlisted `:free` slug.
- [ ] `openrouter/free`, paid fallback, auto-recharge, and silent switching are absent.
- [ ] Routine generation respects the rolling 24-hour window.
- [ ] Final generation starts no later than 30 minutes before kickoff.
- [ ] Unchanged successful content skips the provider.
- [ ] Provider or validation failure preserves a previous publication.
- [ ] A first-generation failure publishes deterministic fallback when evidence exists.
- [ ] Thin evidence renders honest short prose or the controlled limited-evidence state.
- [ ] Every visible generated paragraph maps to admitted claim and evidence IDs.
- [ ] Qualitative magnitude, frequency, continuity, and direction never exceed the plan’s authorized bands.
- [ ] Conditional scenarios appear only when supported and never state a result probability or predicted winner.
- [ ] Verified human context is fresh and sourced; rumours and unsupported coaching or corporate causes never enter the plan.
- [ ] Article prose has no digits outside authorized entity names, no exact statistical quantities,
      and passes score, odds, advice, certainty, causality, entity, claim, evidence, cliché, hard-length,
      locale, scenario, and parity checks.
- [ ] Article length follows the evidence tier without a publication minimum or padding and never exceeds 250 words.
- [ ] Corpus similarity checks pass across every locale and initial editorial angle.
- [ ] Product analytics measure availability and contextual evidence navigation without logging article text.
- [ ] Shadow generation and human six-locale review pass before the app flag is widened.
