create index if not exists idx_research_player_general_stats_lookup
  on public.player_general_stats (league_id, season_id, matches_played, team_id, player_id);

create index if not exists idx_research_player_stats_match_lookup
  on public.player_stats_match (player_id, fixture_id);

create index if not exists idx_research_fixtures_scope_status_date
  on public.fixtures (league_id, season_id, status, date);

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
  next_fixture_id integer,
  next_fixture_date text,
  next_home_team_id integer,
  next_home_team_name text,
  next_home_team_logo_url text,
  next_away_team_id integer,
  next_away_team_name text,
  next_away_team_logo_url text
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
  with base_players as (
    select
      pgs.player_id::integer as player_id,
      coalesce(nullif(p.display_name, ''), p.name, 'Unknown') as player_name,
      p.image_path as player_photo_url,
      pgs.team_id::integer as team_id,
      t.name as team_name,
      t.logo as team_logo_url,
      coalesce(pgs.matches_played, 0) as matches_played,
      case search_research_players.category
        when 'inceppato' then pgs.shots_on_target_avg
        when 'graziato' then pgs.fouls_avg
        when 'spento' then pgs.shots_total_avg
        when 'impreciso' then pgs.shots_on_target_avg
        when 'morbido' then pgs.tackles_avg
      end::numeric as category_avg
    from public.player_general_stats pgs
    join public.players p
      on p.id = pgs.player_id
    join public.teams t
      on t.id = pgs.team_id
    where pgs.league_id = search_research_players.league_id
      and (search_research_players.season_id is null or pgs.season_id = search_research_players.season_id)
      and pgs.player_id is not null
      and p.id is not null
      and (search_research_players.position_type_id is null or p.position_id = search_research_players.position_type_id)
      and (
        search_research_players.position_type_id = 24
        or coalesce(p.position_id, -1) <> 24
      )
      and coalesce(pgs.matches_played, 0) >= greatest(coalesce(search_research_players.min_matches, 1), 0)
  ),
  eligible_players as (
    select *
    from base_players bp
    where bp.category_avg is not null
      and bp.category_avg >= coalesce(search_research_players.avg_threshold, 0)
  ),
  played_stats as (
    select
      ep.player_id,
      psm.fixture_id::integer as fixture_id,
      coalesce(psm.minutes_played, 0)::integer as minutes_played,
      case search_research_players.category
        when 'inceppato' then coalesce(psm.goals, 0) > 0
        when 'graziato' then coalesce(psm.yellow_cards, 0) > 0 or coalesce(psm.red_cards, 0) > 0
        when 'spento' then coalesce(psm.shots_total, 0) > 0
        when 'impreciso' then coalesce(psm.shots_on_target, 0) > 0
        when 'morbido' then coalesce(psm.tackles, 0) > 0
      end as has_event,
      f.date as fixture_date,
      f.home_team_id::integer as home_team_id,
      home_team.name as home_team_name,
      home_team.logo as home_team_logo_url,
      f.away_team_id::integer as away_team_id,
      away_team.name as away_team_name,
      away_team.logo as away_team_logo_url,
      row_number() over (
        partition by ep.player_id
        order by f.date asc nulls last, f.id asc
      ) as played_index
    from eligible_players ep
    join public.player_stats_match psm
      on psm.player_id = ep.player_id
    join public.fixtures f
      on f.id = psm.fixture_id
    left join public.teams home_team
      on home_team.id = f.home_team_id
    left join public.teams away_team
      on away_team.id = f.away_team_id
    where f.league_id = search_research_players.league_id
      and (search_research_players.season_id is null or f.season_id = search_research_players.season_id)
      and upper(coalesce(f.status, '')) in ('FT', 'AET', 'PEN')
      and coalesce(psm.minutes_played, 0) > 0
  ),
  played_counts as (
    select
      ps.player_id,
      count(*)::integer as played_count
    from played_stats ps
    group by ps.player_id
  ),
  last_events as (
    select distinct on (ps.player_id)
      ps.player_id,
      ps.fixture_id,
      ps.fixture_date,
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
      ep.player_id,
      ep.player_name,
      ep.player_photo_url,
      ep.team_id,
      ep.team_name,
      ep.team_logo_url,
      greatest(coalesce(pc.played_count, 0) - coalesce(le.played_index, 0), 0)::integer as delay_matches,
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
      le.away_team_logo_url as last_away_team_logo_url
    from eligible_players ep
    left join played_stats ps
      on ps.player_id = ep.player_id
    left join played_counts pc
      on pc.player_id = ep.player_id
    left join last_events le
      on le.player_id = ep.player_id
    group by
      ep.player_id,
      ep.player_name,
      ep.player_photo_url,
      ep.team_id,
      ep.team_name,
      ep.team_logo_url,
      pc.played_count,
      le.played_index,
      le.fixture_id,
      le.fixture_date,
      le.home_team_id,
      le.home_team_name,
      le.home_team_logo_url,
      le.away_team_id,
      le.away_team_name,
      le.away_team_logo_url
  ),
  filtered_delays as (
    select *
    from delays d
    where d.delay_matches >= greatest(coalesce(search_research_players.min_no_event_matches, 1), 0)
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
     and (search_research_players.season_id is null or f.season_id = search_research_players.season_id)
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
    nf.fixture_id as next_fixture_id,
    nf.fixture_date::text as next_fixture_date,
    nf.home_team_id as next_home_team_id,
    nf.home_team_name as next_home_team_name,
    nf.home_team_logo_url as next_home_team_logo_url,
    nf.away_team_id as next_away_team_id,
    nf.away_team_name as next_away_team_name,
    nf.away_team_logo_url as next_away_team_logo_url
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
) is 'Read model for league research player droughts. Keeps category/event semantics in SQL and returns factual match/team/player data only.';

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
) to service_role;
