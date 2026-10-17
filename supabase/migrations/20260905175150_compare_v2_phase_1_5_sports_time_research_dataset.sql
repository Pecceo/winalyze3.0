begin;

-- Phase 1.5 is deliberately research-only. These snapshots may support
-- hypothesis selection and temporal CV, never shadow, inference or production.
create table compare_v2.research_goal_dataset_runs (
  run_id uuid primary key default gen_random_uuid(),
  max_fixture_kickoff timestamptz not null,
  score_policy_id text not null default 'goal_ft_90',
  score_policy_version text not null default '1.0.0',
  source_relation text not null default 'public.fixtures' check (source_relation = 'public.fixtures'),
  dataset_hash text not null check (dataset_hash ~ '^[0-9a-f]{64}$'),
  coverage jsonb not null check (jsonb_typeof(coverage) = 'object'),
  dataset_classification text not null default 'research_only' check (dataset_classification = 'research_only'),
  created_at timestamptz not null default clock_timestamp()
);

create table compare_v2.research_goal_dataset_rows (
  run_id uuid not null references compare_v2.research_goal_dataset_runs(run_id) on delete restrict,
  fixture_id integer not null,
  kickoff timestamptz not null,
  league_id integer,
  season_id integer,
  home_team_id integer,
  away_team_id integer,
  goal_ft_90_home integer not null check (goal_ft_90_home >= 0),
  goal_ft_90_away integer not null check (goal_ft_90_away >= 0),
  one_x_two_ft_90 text not null check (one_x_two_ft_90 in ('H','D','A')),
  raw_source_relation text not null default 'public.fixtures' check (raw_source_relation = 'public.fixtures'),
  raw_fixture_hash text not null check (raw_fixture_hash ~ '^[0-9a-f]{64}$'),
  score_semantics_assumption text not null default 'FT_STATUS_IMPUTED_REGULATION_90'
    check (score_semantics_assumption = 'FT_STATUS_IMPUTED_REGULATION_90'),
  primary key (run_id, fixture_id)
);
create index research_goal_dataset_rows_temporal_idx on compare_v2.research_goal_dataset_rows(run_id,kickoff,fixture_id);

create or replace function compare_v2.research_goal_raw_fixture(p_fixture public.fixtures)
returns jsonb language sql immutable strict security invoker
set search_path=pg_catalog,pg_temp
as $$ select jsonb_build_object('fixture_id',p_fixture.id,'league_id',p_fixture.league_id,'season_id',p_fixture.season_id,'home_team_id',p_fixture.home_team_id,'away_team_id',p_fixture.away_team_id,'kickoff',p_fixture.date,'status',p_fixture.status,'score_home',p_fixture.score_home,'score_away',p_fixture.score_away,'last_updated',p_fixture.last_updated); $$;

create or replace function compare_v2.materialize_goal_ft_90_sports_time_dataset(p_max_fixture_kickoff timestamptz)
returns uuid language plpgsql security invoker set search_path=compare_v2,public,pg_temp as $$
declare v_run_id uuid:=gen_random_uuid(); v_hash text; v_coverage jsonb;
begin
  perform compare_v2.assert_source_allowed('public.fixtures');
  if p_max_fixture_kickoff is null then raise exception using errcode='22023',message='compare_v2.materialize_goal_ft_90_sports_time_dataset: max_fixture_kickoff is required';end if;
  with labelled as (
    select fixture.*,label.home_goals,label.away_goals,label.one_x_two,
      compare_v2.canonical_jsonb_sha256(compare_v2.research_goal_raw_fixture(fixture)) raw_hash
    from public.fixtures fixture
    cross join lateral compare_v2.resolve_goal_ft_90_label(upper(coalesce(fixture.status,'')),fixture.score_home,fixture.score_away,case when upper(coalesce(fixture.status,''))='FT' then 'REGULATION_90' else 'UNKNOWN' end) label
    where fixture.date < p_max_fixture_kickoff and label.label_eligible
  ), aggregate_payload as (
    select coalesce(jsonb_agg(jsonb_build_object('fixture_id',id,'raw_fixture_hash',raw_hash) order by id),'[]'::jsonb) rows_json from labelled
  )
  select compare_v2.canonical_jsonb_sha256(rows_json) into v_hash from aggregate_payload;
  select jsonb_build_object(
    'raw_fixtures_before_cutoff',(select count(*) from public.fixtures where date < p_max_fixture_kickoff),
    'eligible_goal_ft_90_rows',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and score_home is not null and score_away is not null),
    'excluded_non_ft_or_missing_score',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and not(upper(coalesce(status,''))='FT' and score_home is not null and score_away is not null)),
    'source_relation','public.fixtures',
    'score_semantics_assumption','FT_STATUS_IMPUTED_REGULATION_90'
  ) into v_coverage;
  insert into compare_v2.research_goal_dataset_runs(run_id,max_fixture_kickoff,dataset_hash,coverage) values(v_run_id,p_max_fixture_kickoff,v_hash,v_coverage);
  insert into compare_v2.research_goal_dataset_rows(run_id,fixture_id,kickoff,league_id,season_id,home_team_id,away_team_id,goal_ft_90_home,goal_ft_90_away,one_x_two_ft_90,raw_fixture_hash)
  select v_run_id,fixture.id,fixture.date,fixture.league_id,fixture.season_id,fixture.home_team_id,fixture.away_team_id,label.home_goals,label.away_goals,label.one_x_two,compare_v2.canonical_jsonb_sha256(compare_v2.research_goal_raw_fixture(fixture))
  from public.fixtures fixture cross join lateral compare_v2.resolve_goal_ft_90_label(upper(coalesce(fixture.status,'')),fixture.score_home,fixture.score_away,case when upper(coalesce(fixture.status,''))='FT' then 'REGULATION_90' else 'UNKNOWN' end) label
  where fixture.date<p_max_fixture_kickoff and label.label_eligible;
  return v_run_id;
end; $$;

create or replace function compare_v2.validate_goal_ft_90_sports_time_split(p_run_id uuid,p_train_end timestamptz,p_validation_end timestamptz)
returns table(train_rows integer,validation_rows integer,train_max_kickoff timestamptz,validation_min_kickoff timestamptz,no_temporal_overlap boolean)
language sql stable security invoker set search_path=compare_v2,pg_temp as $$
  select count(*) filter(where kickoff<p_train_end)::integer,
         count(*) filter(where kickoff>=p_train_end and kickoff<p_validation_end)::integer,
         max(kickoff) filter(where kickoff<p_train_end),
         min(kickoff) filter(where kickoff>=p_train_end and kickoff<p_validation_end),
         coalesce(max(kickoff) filter(where kickoff<p_train_end)<p_train_end,true)
         and coalesce(min(kickoff) filter(where kickoff>=p_train_end and kickoff<p_validation_end)>=p_train_end,true)
  from compare_v2.research_goal_dataset_rows
  where run_id=p_run_id;
$$;

create trigger trg_research_goal_dataset_runs_immutable_update before update on compare_v2.research_goal_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_goal_dataset_runs_immutable_delete before delete on compare_v2.research_goal_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_goal_dataset_rows_immutable_update before update on compare_v2.research_goal_dataset_rows for each row execute function compare_v2.reject_mutation();
create trigger trg_research_goal_dataset_rows_immutable_delete before delete on compare_v2.research_goal_dataset_rows for each row execute function compare_v2.reject_mutation();
revoke all on compare_v2.research_goal_dataset_runs,compare_v2.research_goal_dataset_rows from public,anon,authenticated;
revoke execute on function compare_v2.materialize_goal_ft_90_sports_time_dataset(timestamptz),compare_v2.validate_goal_ft_90_sports_time_split(uuid,timestamptz,timestamptz),compare_v2.research_goal_raw_fixture(public.fixtures) from public,anon,authenticated;
grant all on compare_v2.research_goal_dataset_runs,compare_v2.research_goal_dataset_rows to service_role;
grant execute on function compare_v2.materialize_goal_ft_90_sports_time_dataset(timestamptz),compare_v2.validate_goal_ft_90_sports_time_split(uuid,timestamptz,timestamptz) to service_role;
alter table compare_v2.research_goal_dataset_runs enable row level security;
alter table compare_v2.research_goal_dataset_rows enable row level security;
comment on table compare_v2.research_goal_dataset_runs is 'Research-only sports-time GOAL_FT_90/1X2_FT_90 snapshots. Explicitly prohibited from shadow, inference and production.';
commit;
