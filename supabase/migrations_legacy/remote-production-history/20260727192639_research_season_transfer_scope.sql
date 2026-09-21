drop function if exists public.search_research_players(
  integer,
  integer,
  integer,
  text,
  integer,
  numeric,
  integer,
  integer
);

create or replace function public.search_research_players(
  league_id integer,
  season_id integer default null,
  position_type_id integer default null,
  category text default 'inceppato',
  min_matches integer default 1,
  avg_threshold numeric default 1,
  min_no_event_matches integer default 1,
  limit_count integer default 100
)
returns table (
  player_id integer,
  player_name text,
  player_photo_url text,
  team_id integer,
  team_name text,
  team_logo_url text,
  previous_team_id integer,
  previous_team_name text,
  previous_team_logo_url text,
  team_history jsonb,
  category_avg numeric,
  delay_matches integer,
  delay_minutes integer,
  last_fixture_id integer,
  last_fixture_date text,
  last_home_team_id integer,
  last_home_team_name text,
  last_home_team_logo_url text,
  last_away_team_id integer,
  last_away_team_name text,
  last_away_team_logo_url text,
  last_player_team_id integer,
  next_fixture_id integer,
  next_fixture_date text,
  next_home_team_id integer,
  next_home_team_name text,
  next_home_team_logo_url text,
  next_away_team_id integer,
  next_away_team_name text,
  next_away_team_logo_url text,
  next_player_team_id integer
)
language plpgsql
stable
set search_path = public
as $$
begin
  if search_research_players.category not in (
    'inceppato',
    'graziato',
    'spento',
    'impreciso',
    'morbido'
  ) then
    raise exception 'Unsupported research category: %', search_research_players.category
      using errcode = '22023';
  end if;

  return query
  with pgs_scope as (
    select pgs.*
    from public.player_general_stats pgs
    where pgs.league_id = search_research_players.league_id
      and (
        search_research_players.season_id is null
        or pgs.season_id = search_research_players.season_id
      )
      and pgs.player_id is not null
  ),
  season_players as (
    select
      pgs.player_id::integer as player_id,
      coalesce(sum(pgs.matches_played), 0)::integer as matches_played,
      coalesce(
        case
          when count(*) filter (
            where coalesce(pgs.matches_played, 0) > 0
              and pgs.total_shots_on_target is null
          ) = 0
            then sum(pgs.total_shots_on_target)::numeric
              / nullif(sum(coalesce(pgs.matches_played, 0)), 0)
        end,
        sum(pgs.shots_on_target_avg * coalesce(pgs.matches_played, 0))
          / nullif(
            sum(coalesce(pgs.matches_played, 0)) filter (
              where pgs.shots_on_target_avg is not null
            ),
            0
          )
      )::numeric as shots_on_target_avg,
      coalesce(
        case
          when count(*) filter (
            where coalesce(pgs.matches_played, 0) > 0
              and pgs.total_shots_total is null
          ) = 0
            then sum(pgs.total_shots_total)::numeric
              / nullif(sum(coalesce(pgs.matches_played, 0)), 0)
        end,
        sum(pgs.shots_total_avg * coalesce(pgs.matches_played, 0))
          / nullif(
            sum(coalesce(pgs.matches_played, 0)) filter (
              where pgs.shots_total_avg is not null
            ),
            0
          )
      )::numeric as shots_total_avg,
      coalesce(
        case
          when count(*) filter (
            where coalesce(pgs.matches_played, 0) > 0
              and pgs.total_fouls is null
          ) = 0
            then sum(pgs.total_fouls)::numeric
              / nullif(sum(coalesce(pgs.matches_played, 0)), 0)
        end,
        sum(pgs.fouls_avg * coalesce(pgs.matches_played, 0))
          / nullif(
            sum(coalesce(pgs.matches_played, 0)) filter (
              where pgs.fouls_avg is not null
            ),
            0
          )
      )::numeric as fouls_avg,
      coalesce(
        case
          when count(*) filter (
            where coalesce(pgs.matches_played, 0) > 0
              and pgs.total_tackles is null
          ) = 0
            then sum(pgs.total_tackles)::numeric
              / nullif(sum(coalesce(pgs.matches_played, 0)), 0)
        end,
        sum(pgs.tackles_avg * coalesce(pgs.matches_played, 0))
          / nullif(
            sum(coalesce(pgs.matches_played, 0)) filter (
              where pgs.tackles_avg is not null
            ),
            0
          )
      )::numeric as tackles_avg,
      max(pgs.last_updated) as last_updated
    from pgs_scope pgs
    group by pgs.player_id
  ),
  base_players as (
    select
      sp.player_id,
      coalesce(nullif(p.display_name, ''), p.name, 'Unknown') as player_name,
      p.image_path as player_photo_url,
      p.team_id::integer as roster_team_id,
      sp.matches_played,
      sp.last_updated,
      case search_research_players.category
        when 'inceppato' then sp.shots_on_target_avg
        when 'graziato' then sp.fouls_avg
        when 'spento' then sp.shots_total_avg
        when 'impreciso' then sp.shots_on_target_avg
        when 'morbido' then sp.tackles_avg
      end::numeric as category_avg
    from season_players sp
    join public.players p
      on p.id = sp.player_id
    where (
        search_research_players.position_type_id is null
        or p.position_id = search_research_players.position_type_id
      )
      and (
        search_research_players.position_type_id = 24
        or coalesce(p.position_id, -1) <> 24
      )
      and sp.matches_played >= greatest(coalesce(search_research_players.min_matches, 1), 0)
  ),
  eligible_players as (
    select *
    from base_players bp
    where bp.category_avg is not null
      and bp.category_avg >= coalesce(search_research_players.avg_threshold, 0)
  ),
  played_stats_raw as (
    select
      ep.player_id,
      psm.fixture_id::integer as fixture_id,
      coalesce(psm.minutes_played, 0)::integer as minutes_played,
      case search_research_players.category
        when 'inceppato' then coalesce(psm.goals, 0) > 0
        when 'graziato' then
          coalesce(psm.yellow_cards, 0) > 0 or coalesce(psm.red_cards, 0) > 0
        when 'spento' then coalesce(psm.shots_total, 0) > 0
        when 'impreciso' then coalesce(psm.shots_on_target, 0) > 0
        when 'morbido' then coalesce(psm.tackles, 0) > 0
      end as has_event,
      f.date as fixture_date,
      coalesce(
        psm.player_team_id,
        lineup_team.team_id,
        season_fixture_team.team_id
      )::integer as player_team_id,
      f.home_team_id::integer as home_team_id,
      home_team.name as home_team_name,
      home_team.logo as home_team_logo_url,
      f.away_team_id::integer as away_team_id,
      away_team.name as away_team_name,
      away_team.logo as away_team_logo_url
    from eligible_players ep
    join public.player_stats_match psm
      on psm.player_id = ep.player_id
    join public.fixtures f
      on f.id = psm.fixture_id
    left join lateral (
      select l.team_id::integer as team_id
      from public.lineups l
      where psm.player_team_id is null
        and l.player_id = ep.player_id
        and l.fixture_id = f.id
        and l.team_id in (f.home_team_id, f.away_team_id)
      order by l.last_updated desc nulls last, l.team_id asc
      limit 1
    ) lineup_team on true
    left join lateral (
      select scoped.team_id::integer as team_id
      from pgs_scope scoped
      where psm.player_team_id is null
        and lineup_team.team_id is null
        and scoped.player_id = ep.player_id
        and scoped.team_id in (f.home_team_id, f.away_team_id)
      order by scoped.last_updated desc nulls last, scoped.team_id asc
      limit 1
    ) season_fixture_team on true
    left join public.teams home_team
      on home_team.id = f.home_team_id
    left join public.teams away_team
      on away_team.id = f.away_team_id
    where f.league_id = search_research_players.league_id
      and (
        search_research_players.season_id is null
        or f.season_id = search_research_players.season_id
      )
      and upper(coalesce(f.status, '')) in ('FT', 'AET', 'PEN')
      and coalesce(psm.minutes_played, 0) > 0
  ),
  played_stats as (
    select
      psr.*,
      row_number() over (
        partition by psr.player_id
        order by psr.fixture_date asc nulls last, psr.fixture_id asc
      ) as played_index
    from played_stats_raw psr
  ),
  played_counts as (
    select
      ps.player_id,
      count(*)::integer as played_count
    from played_stats ps
    group by ps.player_id
  ),
  team_periods as (
    select
      ps.player_id,
      ps.player_team_id as team_id,
      min(ps.fixture_date) as first_fixture_date,
      max(ps.fixture_date) as last_fixture_date
    from played_stats ps
    where ps.player_team_id is not null
    group by ps.player_id, ps.player_team_id
  ),
  season_team_facts as (
    select
      pgs.player_id::integer as player_id,
      pgs.team_id::integer as team_id,
      tp.first_fixture_date,
      tp.last_fixture_date,
      max(pgs.last_updated) as stats_last_updated
    from pgs_scope pgs
    left join team_periods tp
      on tp.player_id = pgs.player_id
     and tp.team_id = pgs.team_id
    where pgs.team_id is not null
    group by
      pgs.player_id,
      pgs.team_id,
      tp.first_fixture_date,
      tp.last_fixture_date
  ),
  current_team_ids as (
    select
      ep.player_id,
      coalesce(
        roster_scope.team_id,
        latest_played.team_id,
        latest_stats.team_id
      )::integer as team_id
    from eligible_players ep
    left join lateral (
      select stf.team_id
      from season_team_facts stf
      where stf.player_id = ep.player_id
        and stf.team_id = ep.roster_team_id
      limit 1
    ) roster_scope on true
    left join lateral (
      select tp.team_id
      from team_periods tp
      where tp.player_id = ep.player_id
      order by tp.last_fixture_date desc nulls last, tp.team_id asc
      limit 1
    ) latest_played on true
    left join lateral (
      select stf.team_id
      from season_team_facts stf
      where stf.player_id = ep.player_id
      order by stf.stats_last_updated desc nulls last, stf.team_id asc
      limit 1
    ) latest_stats on true
  ),
  previous_team_ids as (
    select
      cti.player_id,
      previous.team_id
    from current_team_ids cti
    left join lateral (
      select stf.team_id
      from season_team_facts stf
      where stf.player_id = cti.player_id
        and stf.team_id <> cti.team_id
      order by
        stf.last_fixture_date desc nulls last,
        stf.stats_last_updated desc nulls last,
        stf.team_id asc
      limit 1
    ) previous on true
  ),
  team_histories as (
    select
      stf.player_id,
      jsonb_agg(
        jsonb_build_object(
          'id', stf.team_id,
          'name', t.name,
          'logo_url', t.logo
        )
        order by
          stf.first_fixture_date asc nulls last,
          stf.stats_last_updated asc nulls last,
          stf.team_id asc
      ) as team_history
    from season_team_facts stf
    join public.teams t
      on t.id = stf.team_id
    group by stf.player_id
  ),
  player_context as (
    select
      ep.player_id,
      ep.player_name,
      ep.player_photo_url,
      ep.category_avg,
      cti.team_id,
      current_team.name as team_name,
      current_team.logo as team_logo_url,
      pti.team_id as previous_team_id,
      previous_team.name as previous_team_name,
      previous_team.logo as previous_team_logo_url,
      coalesce(th.team_history, '[]'::jsonb) as team_history
    from eligible_players ep
    left join current_team_ids cti
      on cti.player_id = ep.player_id
    left join previous_team_ids pti
      on pti.player_id = ep.player_id
    left join public.teams current_team
      on current_team.id = cti.team_id
    left join public.teams previous_team
      on previous_team.id = pti.team_id
    left join team_histories th
      on th.player_id = ep.player_id
  ),
  last_events as (
    select distinct on (ps.player_id)
      ps.player_id,
      ps.fixture_id,
      ps.fixture_date,
      ps.player_team_id,
      ps.home_team_id,
      ps.home_team_name,
      ps.home_team_logo_url,
      ps.away_team_id,
      ps.away_team_name,
      ps.away_team_logo_url,
      ps.played_index::integer as played_index
    from played_stats ps
    where ps.has_event
    order by ps.player_id, ps.played_index desc
  ),
  delays as (
    select
      pc.player_id,
      pc.player_name,
      pc.player_photo_url,
      pc.team_id,
      pc.team_name,
      pc.team_logo_url,
      pc.previous_team_id,
      pc.previous_team_name,
      pc.previous_team_logo_url,
      pc.team_history,
      pc.category_avg,
      greatest(
        coalesce(counts.played_count, 0) - coalesce(le.played_index, 0),
        0
      )::integer as delay_matches,
      coalesce(
        sum(
          case
            when ps.played_index > coalesce(le.played_index, 0)
              then ps.minutes_played
            else 0
          end
        ),
        0
      )::integer as delay_minutes,
      le.fixture_id as last_fixture_id,
      le.fixture_date as last_fixture_date,
      le.home_team_id as last_home_team_id,
      le.home_team_name as last_home_team_name,
      le.home_team_logo_url as last_home_team_logo_url,
      le.away_team_id as last_away_team_id,
      le.away_team_name as last_away_team_name,
      le.away_team_logo_url as last_away_team_logo_url,
      le.player_team_id as last_player_team_id
    from player_context pc
    left join played_stats ps
      on ps.player_id = pc.player_id
    left join played_counts counts
      on counts.player_id = pc.player_id
    left join last_events le
      on le.player_id = pc.player_id
    group by
      pc.player_id,
      pc.player_name,
      pc.player_photo_url,
      pc.team_id,
      pc.team_name,
      pc.team_logo_url,
      pc.previous_team_id,
      pc.previous_team_name,
      pc.previous_team_logo_url,
      pc.team_history,
      pc.category_avg,
      counts.played_count,
      le.played_index,
      le.fixture_id,
      le.fixture_date,
      le.home_team_id,
      le.home_team_name,
      le.home_team_logo_url,
      le.away_team_id,
      le.away_team_name,
      le.away_team_logo_url,
      le.player_team_id
  ),
  filtered_delays as (
    select *
    from delays d
    where d.delay_matches >= greatest(
      coalesce(search_research_players.min_no_event_matches, 1),
      0
    )
  ),
  next_fixture_candidates as (
    select
      fd.team_id,
      f.id::integer as fixture_id,
      f.date as fixture_date,
      f.home_team_id::integer as home_team_id,
      home_team.name as home_team_name,
      home_team.logo as home_team_logo_url,
      f.away_team_id::integer as away_team_id,
      away_team.name as away_team_name,
      away_team.logo as away_team_logo_url,
      row_number() over (
        partition by fd.team_id
        order by f.date asc nulls last, f.id asc
      ) as fixture_rank
    from (
      select distinct inner_fd.team_id
      from filtered_delays inner_fd
      where inner_fd.team_id is not null
    ) fd
    join public.fixtures f
      on f.league_id = search_research_players.league_id
     and (
       search_research_players.season_id is null
       or f.season_id = search_research_players.season_id
     )
     and f.date is not null
     and f.date >= timezone('utc', now())
     and upper(coalesce(f.status, '')) not in ('FT', 'AET', 'PEN')
     and (f.home_team_id = fd.team_id or f.away_team_id = fd.team_id)
    left join public.teams home_team
      on home_team.id = f.home_team_id
    left join public.teams away_team
      on away_team.id = f.away_team_id
  ),
  next_fixtures as (
    select *
    from next_fixture_candidates nfc
    where nfc.fixture_rank = 1
  )
  select
    fd.player_id,
    fd.player_name,
    fd.player_photo_url,
    fd.team_id,
    fd.team_name,
    fd.team_logo_url,
    fd.previous_team_id,
    fd.previous_team_name,
    fd.previous_team_logo_url,
    fd.team_history,
    fd.category_avg,
    fd.delay_matches,
    fd.delay_minutes,
    fd.last_fixture_id,
    fd.last_fixture_date::text,
    fd.last_home_team_id,
    fd.last_home_team_name,
    fd.last_home_team_logo_url,
    fd.last_away_team_id,
    fd.last_away_team_name,
    fd.last_away_team_logo_url,
    fd.last_player_team_id,
    nf.fixture_id as next_fixture_id,
    nf.fixture_date::text as next_fixture_date,
    nf.home_team_id as next_home_team_id,
    nf.home_team_name as next_home_team_name,
    nf.home_team_logo_url as next_home_team_logo_url,
    nf.away_team_id as next_away_team_id,
    nf.away_team_name as next_away_team_name,
    nf.away_team_logo_url as next_away_team_logo_url,
    fd.team_id as next_player_team_id
  from filtered_delays fd
  left join next_fixtures nf
    on nf.team_id = fd.team_id
  order by fd.delay_minutes desc, fd.delay_matches desc, fd.player_id asc
  limit least(greatest(coalesce(search_research_players.limit_count, 100), 1), 500);
end;
$$;

comment on function public.search_research_players(
  integer,
  integer,
  integer,
  text,
  integer,
  numeric,
  integer,
  integer
) is 'Read model for season-wide league research droughts with transfer history and current-team context.';

grant execute on function public.search_research_players(
  integer,
  integer,
  integer,
  text,
  integer,
  numeric,
  integer,
  integer
) to anon;
grant execute on function public.search_research_players(
  integer,
  integer,
  integer,
  text,
  integer,
  numeric,
  integer,
  integer
) to authenticated;
grant execute on function public.search_research_players(
  integer,
  integer,
  integer,
  text,
  integer,
  numeric,
  integer,
  integer
) to service_role;;
