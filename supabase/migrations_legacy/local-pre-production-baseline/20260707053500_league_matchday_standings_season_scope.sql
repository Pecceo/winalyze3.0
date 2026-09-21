create index if not exists idx_league_matchday_fixtures_season_round_lookup
  on public.fixtures (league_id, season_id, round, date, id);

create index if not exists idx_league_matchday_fixtures_season_name_round_lookup
  on public.fixtures (league_id, season_id, name_round, date, id);

create index if not exists idx_league_matchday_fixtures_season_date_lookup
  on public.fixtures (league_id, season_id, date, id);

create index if not exists idx_league_standings_season_lookup
  on public.standings (league_id, season_id, points desc, goals_for desc, goals_against asc, team_id);

drop function if exists public.get_league_matchday(integer, text, timestamptz, timestamptz, text);

create or replace function public.get_league_matchday(
  p_league_id integer,
  p_selected_round text default null,
  p_window_start timestamptz default null,
  p_window_end timestamptz default null,
  p_mode text default 'classic',
  p_season_id integer default null
)
returns table (
  rounds jsonb,
  default_round text,
  selected_round text,
  fixtures jsonb
)
language sql
stable
set search_path = public
as $$
  with params as (
    select
      p_league_id as league_id,
      case
        when p_season_id is not null and p_season_id > 0 then p_season_id
        else null
      end as season_id,
      nullif(btrim(p_selected_round), '') as requested_round,
      case
        when lower(coalesce(p_mode, 'classic')) = 'domestic_cup' then 'domestic_cup'
        else 'classic'
      end as mode,
      p_window_start as window_start,
      p_window_end as window_end
  ),
  league_fixtures as (
    select
      f.id,
      f.league_id,
      f.season_id,
      f.round,
      f.name_round,
      f.date,
      f.status,
      f.score_home,
      f.score_away,
      f.home_team_id,
      f.away_team_id,
      f.referee_id,
      case
        when p.mode = 'domestic_cup' then coalesce(
          nullif(btrim(f.name_round), ''),
          nullif(btrim(f.round), '')
        )
        else coalesce(
          nullif(btrim(f.round), ''),
          nullif(btrim(f.name_round), '')
        )
      end as resolved_round
    from public.fixtures f
    cross join params p
    where f.league_id = p.league_id
      and (p.season_id is null or f.season_id = p.season_id)
  ),
  round_windows as (
    select
      lf.resolved_round,
      min(lf.date) as first_date,
      max(lf.date) as last_date
    from league_fixtures lf
    where lf.resolved_round is not null
      and lf.date is not null
    group by lf.resolved_round
  ),
  ordered_rounds as (
    select
      rw.resolved_round,
      row_number() over (
        order by
          case
            when (select mode from params) = 'domestic_cup' then rw.first_date
            else null
          end asc nulls last,
          case
            when (select mode from params) = 'classic'
              then nullif(regexp_replace(rw.resolved_round, '\D', '', 'g'), '')::integer
            else null
          end asc nulls last,
          rw.resolved_round asc
      ) as sort_order
    from round_windows rw
  ),
  current_window_rows as (
    select lf.resolved_round, lf.date
    from league_fixtures lf
    cross join params p
    where p.window_start is not null
      and p.window_end is not null
      and lf.date >= p.window_start
      and lf.date < p.window_end
    order by lf.date asc nulls last, lf.id asc
    limit 20
  ),
  current_window_state as (
    select
      count(*)::integer as row_count,
      (
        select cwr.resolved_round
        from current_window_rows cwr
        where cwr.resolved_round is not null
        order by cwr.date asc nulls last
        limit 1
      ) as resolved_round
  ),
  active_round_window as (
    select rw.resolved_round
    from round_windows rw
    cross join params p
    where p.window_start is not null
      and p.window_end is not null
      and rw.first_date < p.window_end
      and rw.last_date >= p.window_start
    order by rw.first_date asc nulls last, rw.resolved_round asc
    limit 1
  ),
  next_fixture_round as (
    select rw.resolved_round
    from round_windows rw
    cross join params p
    where (
        (p.window_end is not null and rw.first_date >= p.window_end)
        or (p.window_end is null and rw.first_date >= now())
      )
    order by rw.first_date asc nulls last, rw.resolved_round asc
    limit 1
  ),
  last_fixture_round as (
    select rw.resolved_round
    from round_windows rw
    order by rw.first_date desc nulls last, rw.resolved_round asc
    limit 1
  ),
  default_round_value as (
    select
      case
        when cws.row_count > 0 and cws.resolved_round is not null then cws.resolved_round
        else coalesce(
          (select arw.resolved_round from active_round_window arw limit 1),
          (select nfr.resolved_round from next_fixture_round nfr limit 1),
          (select lfr.resolved_round from last_fixture_round lfr limit 1)
        )
      end as round
    from current_window_state cws
  ),
  selected_round_value as (
    select coalesce(p.requested_round, drv.round) as round
    from params p
    cross join default_round_value drv
  ),
  selected_fixtures as (
    select lf.*
    from league_fixtures lf
    cross join selected_round_value srv
    where srv.round is not null
      and lf.resolved_round = srv.round
  ),
  shootouts as (
    select
      sf.id as fixture_id,
      count(*) filter (
        where e.type = 23
          and e.participant_id is not null
          and e.participant_id = sf.home_team_id
      )::integer as home_score,
      count(*) filter (
        where e.type = 23
          and e.participant_id is not null
          and e.participant_id = sf.away_team_id
      )::integer as away_score,
      count(*) filter (
        where e.participant_id is not null
          and (e.participant_id = sf.home_team_id or e.participant_id = sf.away_team_id)
      )::integer as event_count
    from selected_fixtures sf
    join public.events e
      on e.fixture_id = sf.id
     and e.type in (22, 23)
    group by sf.id
  ),
  fixture_rows as (
    select
      sf.id,
      sf.date,
      jsonb_build_object(
        'id', sf.id,
        'league_id', sf.league_id,
        'season_id', sf.season_id,
        'round', sf.resolved_round,
        'date', sf.date,
        'status', coalesce(sf.status, 'NS'),
        'score_home', sf.score_home,
        'score_away', sf.score_away,
        'home_team',
          case
            when home_team.id is null then null
            else jsonb_build_object('id', home_team.id, 'name', home_team.name, 'logo', home_team.logo)
          end,
        'away_team',
          case
            when away_team.id is null then null
            else jsonb_build_object('id', away_team.id, 'name', away_team.name, 'logo', away_team.logo)
          end,
        'referee_id', sf.referee_id,
        'referee',
          case
            when referee.id is null then null
            else jsonb_build_object('id', referee.id, 'common_name', referee.common_name)
          end,
        'penaltyShootout',
          case
            when sh.event_count is null or sh.event_count = 0 then null
            else jsonb_build_object('homeScore', sh.home_score, 'awayScore', sh.away_score)
          end
      ) as fixture_json
    from selected_fixtures sf
    left join public.teams home_team
      on home_team.id = sf.home_team_id
    left join public.teams away_team
      on away_team.id = sf.away_team_id
    left join public.referees referee
      on referee.id = sf.referee_id
    left join shootouts sh
      on sh.fixture_id = sf.id
    order by sf.date asc nulls last, sf.id asc
  )
  select
    coalesce(
      (
        select jsonb_agg(orounds.resolved_round order by orounds.sort_order)
        from ordered_rounds orounds
      ),
      '[]'::jsonb
    ) as rounds,
    drv.round as default_round,
    srv.round as selected_round,
    coalesce(
      (
        select jsonb_agg(fr.fixture_json order by fr.date asc nulls last, fr.id asc)
        from fixture_rows fr
      ),
      '[]'::jsonb
    ) as fixtures
  from default_round_value drv
  cross join selected_round_value srv;
$$;

comment on function public.get_league_matchday(integer, text, timestamptz, timestamptz, text, integer) is
  'Read model for leagues matchday scoped by optional season. Default round uses current day fixture, active round window, next future round, then final round fallback.';

grant execute on function public.get_league_matchday(integer, text, timestamptz, timestamptz, text, integer) to anon;
grant execute on function public.get_league_matchday(integer, text, timestamptz, timestamptz, text, integer) to authenticated;
grant execute on function public.get_league_matchday(integer, text, timestamptz, timestamptz, text, integer) to service_role;

notify pgrst, 'reload schema';
