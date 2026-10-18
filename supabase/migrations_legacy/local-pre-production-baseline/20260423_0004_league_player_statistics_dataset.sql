create or replace function public.get_league_player_statistics_dataset(
  p_league_id integer,
  p_season_id integer default null,
  p_categories text[] default null,
  p_limit_count integer default 20,
  p_min_matches integer default 5
)
returns table (
  category_key text,
  row_rank integer,
  player_id integer,
  player_name text,
  player_display_name text,
  country_id integer,
  player_photo_url text,
  team_id integer,
  team_name text,
  team_logo_url text,
  stat_value double precision,
  matches_played integer,
  category_sample_count integer,
  min_matches_blocked boolean
)
language plpgsql
stable
set search_path = public
as $$
declare
  requested_categories text[] := coalesce(
    p_categories,
    array[
      'total_goals',
      'total_assists',
      'rating_avg',
      'minutes_played_avg',
      'shots_total_avg',
      'shots_on_target_avg',
      'key_passes_avg',
      'successful_dribbles_avg',
      'fouls_avg',
      'fouls_drawn_avg',
      'tackles_avg'
    ]::text[]
  );
  invalid_categories text[];
  safe_limit integer := least(greatest(coalesce(p_limit_count, 20), 1), 100);
  safe_min_matches integer := greatest(coalesce(p_min_matches, 5), 0);
begin
  if coalesce(array_length(requested_categories, 1), 0) = 0 then
    requested_categories := array[
      'total_goals',
      'total_assists',
      'rating_avg',
      'minutes_played_avg',
      'shots_total_avg',
      'shots_on_target_avg',
      'key_passes_avg',
      'successful_dribbles_avg',
      'fouls_avg',
      'fouls_drawn_avg',
      'tackles_avg'
    ]::text[];
  end if;

  select array_agg(candidate.category_key order by candidate.category_key)
  into invalid_categories
  from (
    select distinct requested.category_key
    from unnest(requested_categories) as requested(category_key)
    where requested.category_key not in (
      'total_goals',
      'total_assists',
      'rating_avg',
      'minutes_played_avg',
      'shots_total_avg',
      'shots_on_target_avg',
      'key_passes_avg',
      'successful_dribbles_avg',
      'fouls_avg',
      'fouls_drawn_avg',
      'tackles_avg'
    )
  ) as candidate;

  if coalesce(array_length(invalid_categories, 1), 0) > 0 then
    raise exception 'Unsupported league statistics categories: %',
      array_to_string(invalid_categories, ', ')
      using errcode = '22023';
  end if;

  return query
  with requested_category_meta as (
    select *
    from (
      values
        ('total_goals'::text, false, false),
        ('total_assists'::text, false, false),
        ('rating_avg'::text, false, true),
        ('minutes_played_avg'::text, true, true),
        ('shots_total_avg'::text, false, true),
        ('shots_on_target_avg'::text, false, true),
        ('key_passes_avg'::text, false, true),
        ('successful_dribbles_avg'::text, false, true),
        ('fouls_avg'::text, false, true),
        ('fouls_drawn_avg'::text, false, true),
        ('tackles_avg'::text, false, true)
    ) as meta(category_key, exclude_goalkeepers, apply_min_matches)
  ),
  requested_categories_scoped as (
    select
      requested.category_key,
      requested.ordinality::integer as category_order,
      meta.exclude_goalkeepers,
      meta.apply_min_matches
    from unnest(requested_categories) with ordinality as requested(category_key, ordinality)
    join requested_category_meta meta
      on meta.category_key = requested.category_key
  ),
  base_rows as (
    select
      rc.category_key,
      rc.category_order,
      rc.apply_min_matches,
      pgs.player_id::integer as player_id,
      p.name as player_name,
      nullif(p.display_name, '') as player_display_name,
      p.country_id::integer as country_id,
      p.image_path as player_photo_url,
      pgs.team_id::integer as team_id,
      t.name as team_name,
      t.logo as team_logo_url,
      metric.stat_value,
      coalesce(pgs.matches_played, 0)::integer as matches_played
    from public.player_general_stats pgs
    join public.players p
      on p.id = pgs.player_id
    join public.teams t
      on t.id = pgs.team_id
    cross join lateral (
      values
        ('total_goals'::text, pgs.total_goals::double precision),
        ('total_assists'::text, pgs.total_assists::double precision),
        ('rating_avg'::text, pgs.rating_avg::double precision),
        ('minutes_played_avg'::text, pgs.minutes_played_avg::double precision),
        ('shots_total_avg'::text, pgs.shots_total_avg::double precision),
        ('shots_on_target_avg'::text, pgs.shots_on_target_avg::double precision),
        ('key_passes_avg'::text, pgs.key_passes_avg::double precision),
        ('successful_dribbles_avg'::text, pgs.successful_dribbles_avg::double precision),
        ('fouls_avg'::text, pgs.fouls_avg::double precision),
        ('fouls_drawn_avg'::text, pgs.fouls_drawn_avg::double precision),
        ('tackles_avg'::text, pgs.tackles_avg::double precision)
    ) as metric(category_key, stat_value)
    join requested_categories_scoped rc
      on rc.category_key = metric.category_key
    where pgs.league_id = p_league_id
      and (p_season_id is null or pgs.season_id = p_season_id)
      and metric.stat_value is not null
      and (
        pgs.team_id is null
        or p.team_id is null
        or pgs.team_id = p.team_id
      )
      and (
        not rc.exclude_goalkeepers
        or coalesce(p.position_id, -1) <> 24
      )
  ),
  eligible_rows as (
    select br.*
    from base_rows br
    where not br.apply_min_matches
      or br.matches_played >= safe_min_matches
  ),
  eligible_counts as (
    select
      er.category_key,
      count(*)::integer as category_sample_count
    from eligible_rows er
    group by er.category_key
  ),
  below_threshold_counts as (
    select
      br.category_key,
      count(*)::integer as below_threshold_count
    from base_rows br
    where br.apply_min_matches
      and br.matches_played < safe_min_matches
    group by br.category_key
  ),
  category_state as (
    select
      rc.category_key,
      coalesce(ec.category_sample_count, 0)::integer as category_sample_count,
      case
        when rc.apply_min_matches
          and coalesce(ec.category_sample_count, 0) = 0
          and coalesce(btc.below_threshold_count, 0) > 0
          then true
        else false
      end as min_matches_blocked
    from requested_categories_scoped rc
    left join eligible_counts ec
      on ec.category_key = rc.category_key
    left join below_threshold_counts btc
      on btc.category_key = rc.category_key
  ),
  ranked_rows as (
    select
      er.category_key,
      er.category_order,
      er.player_id,
      er.player_name,
      er.player_display_name,
      er.country_id,
      er.player_photo_url,
      er.team_id,
      er.team_name,
      er.team_logo_url,
      er.stat_value,
      er.matches_played,
      row_number() over (
        partition by er.category_key
        order by er.stat_value desc, er.player_id asc
      )::integer as row_rank
    from eligible_rows er
  )
  select
    rc.category_key,
    rr.row_rank,
    rr.player_id,
    rr.player_name,
    rr.player_display_name,
    rr.country_id,
    rr.player_photo_url,
    rr.team_id,
    rr.team_name,
    rr.team_logo_url,
    rr.stat_value,
    rr.matches_played,
    cs.category_sample_count,
    cs.min_matches_blocked
  from requested_categories_scoped rc
  join category_state cs
    on cs.category_key = rc.category_key
  left join ranked_rows rr
    on rr.category_key = rc.category_key
   and rr.row_rank <= safe_limit
  order by rc.category_order asc, rr.row_rank asc nulls last, rr.player_id asc;
end;
$$;

comment on function public.get_league_player_statistics_dataset(
  integer,
  integer,
  text[],
  integer,
  integer
) is 'Read model for league player statistics top lists. Returns factual player/team/stat rows plus per-category sample counts and minimum-match blocking flags; UI copy and presentation remain in TypeScript.';

grant execute on function public.get_league_player_statistics_dataset(
  integer,
  integer,
  text[],
  integer,
  integer
) to anon;
grant execute on function public.get_league_player_statistics_dataset(
  integer,
  integer,
  text[],
  integer,
  integer
) to authenticated;
grant execute on function public.get_league_player_statistics_dataset(
  integer,
  integer,
  text[],
  integer,
  integer
) to service_role;
