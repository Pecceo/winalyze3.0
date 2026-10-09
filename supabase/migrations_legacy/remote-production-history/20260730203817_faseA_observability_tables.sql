-- FASE A observability tables. RLS ON, no policies (service_role only). Additive, reversible.
create table if not exists public.observability_health_snapshots (
  id                bigserial primary key,
  captured_at       timestamptz not null default now(),
  worst_severity    text not null default 'INFO',
  n8n_http_ok       boolean,
  metrics           jsonb not null default '{}'::jsonb,
  pe_max_id         bigint,
  sync_log_max_id   bigint,
  active_fingerprints text[] not null default '{}',
  note              text
);
create index if not exists idx_obs_snapshots_captured on public.observability_health_snapshots (captured_at desc);
alter table public.observability_health_snapshots enable row level security;
comment on table public.observability_health_snapshots is 'FASE A observability: append-only health snapshots. RLS on, service-role only.';

create table if not exists public.observability_alerts (
  id                bigserial primary key,
  fingerprint       text not null unique,
  severity          text not null,
  component         text not null,
  metric            text,
  observed_value    text,
  threshold         text,
  probable_cause    text,
  suggested_action  text,
  ref               text,
  status            text not null default 'open',
  first_seen        timestamptz not null default now(),
  last_seen         timestamptz not null default now(),
  occurrence_count  integer not null default 1,
  last_notified_at  timestamptz,
  resolved_at       timestamptz,
  payload           jsonb not null default '{}'::jsonb
);
create index if not exists idx_obs_alerts_status on public.observability_alerts (status, severity);
create index if not exists idx_obs_alerts_lastseen on public.observability_alerts (last_seen desc);
alter table public.observability_alerts enable row level security;
comment on table public.observability_alerts is 'FASE A observability: deduplicated alerts (fingerprint) + resolved. RLS on, service-role only.';

create table if not exists public.observability_daily_reports (
  id            bigserial primary key,
  report_date   date not null unique,
  generated_at  timestamptz not null default now(),
  summary       jsonb not null default '{}'::jsonb,
  sent_ok       boolean,
  note          text
);
create index if not exists idx_obs_daily_date on public.observability_daily_reports (report_date desc);
alter table public.observability_daily_reports enable row level security;
comment on table public.observability_daily_reports is 'FASE A observability: daily summary. RLS on, service-role only.';;
