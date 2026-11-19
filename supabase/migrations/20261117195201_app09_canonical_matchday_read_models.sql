-- APP-09 non-LIVE canonical matchday read models.
-- Requires public.fixtures.stage_id and public.fixtures.round_id to be populated
-- by the existing provider writer before this migration is applied.

set local role winai_function_owner;

create function public.get_league_matchday_v2(
  p_league_id integer,
  p_season_id integer default null,
  p_stage_id bigint default null,
  p_round_id bigint default null,
  p_selected_season_id integer default null,
  p_window_start timestamptz default null,
  p_window_end timestamptz default null,
  p_now timestamptz default now(),
  p_mode text default 'classic'
) returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with params as (
    select
      p_league_id as league_id,
      p_season_id as season_id,
      p_stage_id as requested_stage_id,
      p_round_id as requested_round_id,
      p_selected_season_id as requested_selected_season_id,
      coalesce(p_season_id, p_selected_season_id) as effective_season_id,
      (
        p_season_id is not null or p_selected_season_id is not null
      ) as has_effective_season_id,
      (
        p_season_id is null or p_selected_season_id is null or p_season_id = p_selected_season_id
      ) as season_scope_valid,
      (
        p_selected_season_id is not null or p_stage_id is not null or p_round_id is not null
      ) as has_requested_selection,
      (
        p_selected_season_id > 0 and p_stage_id > 0 and p_round_id > 0
      ) as has_complete_requested_selection,
      p_window_start as window_start,
      p_window_end as window_end,
      coalesce(p_now, now()) as now_at,
      case when lower(coalesce(p_mode, 'classic')) = 'domestic_cup'
        then 'domestic_cup' else 'classic' end as mode
  ),
  scoped as (
    select
      f.id,
      f.league_id,
      f.season_id,
      f.stage_id,
      f.round_id,
      f.round,
      f.name_round,
      f.date,
      f.status,
      f.score_home,
      f.score_away,
      f.home_team_id,
      f.away_team_id,
      f.referee_id,
      case when p.mode = 'domestic_cup'
        then coalesce(nullif(btrim(f.name_round), ''), nullif(btrim(f.round), ''))
        else coalesce(nullif(btrim(f.round), ''), nullif(btrim(f.name_round), ''))
      end as round_label
    from public.fixtures f
    cross join params p
    where f.league_id = p.league_id
      and p.has_effective_season_id
      and p.season_scope_valid
      and f.season_id = p.effective_season_id
  ),
  round_catalog as (
    select
      s.season_id,
      s.stage_id,
      s.round_id,
      min(s.round_label) as round_label,
      count(distinct s.round_label)::integer as label_variants,
      count(*) filter (where s.round_label is null)::integer as missing_label_count,
      min(s.date) as first_date,
      max(s.date) as last_date,
      to_timestamp(percentile_cont(0.5) within group (order by extract(epoch from s.date))) as median_date,
      count(s.date)::integer as dated_fixture_count,
      count(*)::integer as observed_fixture_count,
      jsonb_agg(s.id order by s.id) as observed_fixture_ids,
      min(stage_names.stage_name) as stage_label
    from scoped s
    left join lateral (
      select min(st.stage_name) as stage_name
      from public.standings st
      where st.league_id = s.league_id
        and st.season_id = s.season_id
        and st.stage_id = s.stage_id
      having count(distinct st.stage_name) = 1
    ) stage_names on true
    where s.stage_id is not null and s.round_id is not null
    group by s.season_id, s.stage_id, s.round_id
  ),
  default_identity as (
    select rc.season_id, rc.stage_id, rc.round_id
    from round_catalog rc
    cross join params p
    where rc.median_date is not null
      and (p.mode <> 'classic' or rc.dated_fixture_count >= 3)
    order by
      abs(extract(epoch from (rc.median_date - p.now_at))) asc,
      case when p.mode = 'classic' and rc.label_variants = 1 and rc.missing_label_count = 0
                 and btrim(rc.round_label) ~ '^[0-9]{1,10}$'
                 and btrim(rc.round_label)::numeric <= 2147483647
                 and not exists (
                   select 1 from round_catalog other
                   where other.season_id = rc.season_id and other.stage_id = rc.stage_id
                     and other.round_id <> rc.round_id
                     and other.round_label = rc.round_label
                 ) then 0 else 1 end,
      case when rc.median_date >= p.now_at then 0 else 1 end,
      rc.stage_id asc,
      rc.round_id asc
    limit 1
  ),
  selected_identity as (
    select
      case
        when p.has_requested_selection and p.has_complete_requested_selection
             and (p.season_id is null or p.season_id = p.requested_selected_season_id)
          then p.requested_selected_season_id
        when p.has_requested_selection then null
        else d.season_id
      end as season_id,
      case
        when p.has_requested_selection and p.has_complete_requested_selection
             and (p.season_id is null or p.season_id = p.requested_selected_season_id)
          then p.requested_stage_id
        when p.has_requested_selection then null
        else d.stage_id
      end as stage_id,
      case
        when p.has_requested_selection and p.has_complete_requested_selection
             and (p.season_id is null or p.season_id = p.requested_selected_season_id)
          then p.requested_round_id
        when p.has_requested_selection then null
        else d.round_id
      end as round_id
    from params p
    left join default_identity d on true
  ),
  selected_fixtures as (
    select s.*
    from scoped s
    cross join selected_identity si
    where si.stage_id is not null and si.round_id is not null
      and s.season_id = si.season_id
      and s.stage_id = si.stage_id and s.round_id = si.round_id
  ),
  shootouts as (
    select
      sf.id as fixture_id,
      count(*) filter (where e.type = 23 and e.participant_id = sf.home_team_id)::integer as home_score,
      count(*) filter (where e.type = 23 and e.participant_id = sf.away_team_id)::integer as away_score,
      count(*) filter (where e.participant_id in (sf.home_team_id, sf.away_team_id))::integer as event_count
    from selected_fixtures sf
    join public.events e on e.fixture_id = sf.id and e.type in (22, 23)
    group by sf.id
  ),
  fixture_json as (
    select
      sf.id,
      sf.date,
      jsonb_build_object(
        'id', sf.id,
        'league_id', sf.league_id,
        'season_id', sf.season_id,
        'stage_id', sf.stage_id,
        'round_id', sf.round_id,
        'round', sf.round_label,
        'date', sf.date,
        'status', sf.status,
        'score_home', sf.score_home,
        'score_away', sf.score_away,
        'home_team', case when ht.id is null then null else jsonb_build_object('id', ht.id, 'name', ht.name, 'logo', ht.logo) end,
        'away_team', case when at.id is null then null else jsonb_build_object('id', at.id, 'name', at.name, 'logo', at.logo) end,
        'referee_id', sf.referee_id,
        'referee', case when r.id is null then null else jsonb_build_object('id', r.id, 'common_name', r.common_name) end,
        'penaltyShootout', case when sh.event_count is null or sh.event_count = 0
          then null else jsonb_build_object('homeScore', sh.home_score, 'awayScore', sh.away_score) end
      ) as value
    from selected_fixtures sf
    left join public.teams ht on ht.id = sf.home_team_id
    left join public.teams at on at.id = sf.away_team_id
    left join public.referees r on r.id = sf.referee_id
    left join shootouts sh on sh.fixture_id = sf.id
  )
  select jsonb_build_object(
    'input_error', (
      select case
        when not p.season_scope_valid then 'season_scope_conflict'
        when p.has_requested_selection and p.has_complete_requested_selection is not true then 'incomplete_canonical_selection'
        else null
      end
      from params p
    ),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object(
        'key', rc.season_id::text || ':' || rc.stage_id::text || ':' || rc.round_id::text,
        'season_id', rc.season_id,
        'stage_id', rc.stage_id,
        'round_id', rc.round_id,
        'stage_label', rc.stage_label,
        'round_label', case when rc.label_variants = 1 and rc.missing_label_count = 0 then rc.round_label else null end,
        'round_order', case
          when (select mode from params) = 'classic'
            and rc.label_variants = 1
            and rc.missing_label_count = 0
            and btrim(rc.round_label) ~ '^[0-9]{1,10}$'
            and btrim(rc.round_label)::numeric <= 2147483647
            and not exists (
              select 1 from round_catalog other
              where other.season_id = rc.season_id and other.stage_id = rc.stage_id
                and other.round_id <> rc.round_id
                and other.round_label = rc.round_label
            )
          then btrim(rc.round_label)::integer else null end,
        'order_reliable', (
          (select mode from params) = 'classic'
          and rc.label_variants = 1
          and rc.missing_label_count = 0
          and btrim(rc.round_label) ~ '^[0-9]{1,10}$'
          and btrim(rc.round_label)::numeric <= 2147483647
          and not exists (
            select 1 from round_catalog other
            where other.season_id = rc.season_id and other.stage_id = rc.stage_id
              and other.round_id <> rc.round_id
              and other.round_label = rc.round_label
          )
        ),
        'sequence_complete', false,
        'roster_complete', false,
        'first_date', rc.first_date,
        'last_date', rc.last_date,
        'observed_fixture_count', rc.observed_fixture_count,
        'observed_fixture_ids', rc.observed_fixture_ids
      ) order by rc.stage_label asc nulls last,
               case when (select mode from params) = 'classic'
                         and rc.label_variants = 1
                         and rc.missing_label_count = 0
                         and btrim(rc.round_label) ~ '^[0-9]{1,10}$'
                         and btrim(rc.round_label)::numeric <= 2147483647
                         and not exists (
                           select 1 from round_catalog other
                           where other.season_id = rc.season_id and other.stage_id = rc.stage_id
                             and other.round_id <> rc.round_id
                             and other.round_label = rc.round_label
                         )
                    then btrim(rc.round_label)::integer end asc nulls last,
               rc.round_label asc nulls last,
               rc.stage_id asc,
               rc.round_id asc)
      from round_catalog rc
    ), '[]'::jsonb),
    'default_round', (
      select rc.season_id::text || ':' || rc.stage_id::text || ':' || rc.round_id::text
      from round_catalog rc
      cross join default_identity di
      where rc.season_id = di.season_id and rc.stage_id = di.stage_id and rc.round_id = di.round_id
    ),
    'selected_round', (
      select rc.season_id::text || ':' || rc.stage_id::text || ':' || rc.round_id::text
      from round_catalog rc
      cross join selected_identity si
      where rc.season_id = si.season_id and rc.stage_id = si.stage_id and rc.round_id = si.round_id
    ),
    'unassigned_fixture_count', (select count(*)::integer from scoped s where s.stage_id is null or s.round_id is null),
    'fixtures', coalesce((select jsonb_agg(fj.value order by fj.date asc nulls last, fj.id asc) from fixture_json fj), '[]'::jsonb)
  );
$$;

create function public.get_league_schedule_index_v1(
  p_league_id integer,
  p_season_id integer
) returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'league_id', p_league_id,
    'season_id', p_season_id,
    'completeness', case
      when count(*) = 0 or count(*) filter (where f.stage_id is null or f.round_id is null) = count(*)
        then 'unavailable'
      else 'partial'
    end,
    'snapshot_as_of', null,
    'fixtures', coalesce(jsonb_agg(jsonb_build_object(
      'fixture_id', f.id,
      'stage_id', f.stage_id,
      'round_id', f.round_id,
      'kickoff_at', f.date,
      'status', f.status,
      'has_kickoff_at', f.date is not null
    ) order by f.id), '[]'::jsonb),
    'unassigned_fixture_count', count(*) filter (where f.stage_id is null or f.round_id is null)::integer
  )
  from public.fixtures f
  where f.league_id = p_league_id and f.season_id = p_season_id;
$$;

revoke all on function public.get_league_matchday_v2(integer, integer, bigint, bigint, integer, timestamptz, timestamptz, timestamptz, text) from public, service_role;
revoke all on function public.get_league_schedule_index_v1(integer, integer) from public, service_role;
grant execute on function public.get_league_matchday_v2(integer, integer, bigint, bigint, integer, timestamptz, timestamptz, timestamptz, text) to anon, authenticated;
grant execute on function public.get_league_schedule_index_v1(integer, integer) to anon, authenticated;

reset role;
