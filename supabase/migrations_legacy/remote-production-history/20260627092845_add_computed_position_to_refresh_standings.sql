CREATE OR REPLACE FUNCTION public.refresh_standings_for_context(p_league_id integer, p_season_id integer, p_form_matches integer DEFAULT 5)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
begin
  if p_league_id is null or p_season_id is null then
    return;
  end if;

  delete from public.standings
  where league_id = p_league_id
    and season_id = p_season_id;

  insert into public.standings (
    league_id,
    season_id,
    team_id,
    played,
    won,
    draw,
    lost,
    goals_for,
    goals_against,
    points,
    position,
    form,
    data,
    last_updated
  )
  with finished as (
    select
      f.id,
      f.league_id,
      f.season_id,
      f.date,
      f.home_team_id,
      f.away_team_id,
      f.score_home,
      f.score_away
    from public.fixtures f
    where f.league_id = p_league_id
      and f.season_id = p_season_id
      and f.status in ('FT','AET','FTP')
      and f.score_home is not null
      and f.score_away is not null
  ),

  team_fixtures as (
    select
      f.id as fixture_id,
      f.league_id,
      f.season_id,
      f.date,
      f.home_team_id as team_id,
      f.score_home as gf,
      f.score_away as ga,
      case when f.score_home > f.score_away then 1 else 0 end as win,
      case when f.score_home = f.score_away then 1 else 0 end as draw,
      case when f.score_home < f.score_away then 1 else 0 end as loss,
      case
        when f.score_home > f.score_away then 'W'
        when f.score_home = f.score_away then 'D'
        else 'L'
      end as res
    from finished f

    union all

    select
      f.id as fixture_id,
      f.league_id,
      f.season_id,
      f.date,
      f.away_team_id as team_id,
      f.score_away as gf,
      f.score_home as ga,
      case when f.score_away > f.score_home then 1 else 0 end as win,
      case when f.score_away = f.score_home then 1 else 0 end as draw,
      case when f.score_away < f.score_home then 1 else 0 end as loss,
      case
        when f.score_away > f.score_home then 'W'
        when f.score_away = f.score_home then 'D'
        else 'L'
      end as res
    from finished f
  ),

  agg as (
    select
      tf.team_id,
      tf.league_id,
      tf.season_id,
      count(*)::int as played,
      sum(tf.win)::int as won,
      sum(tf.draw)::int as draw,
      sum(tf.loss)::int as lost,
      sum(tf.gf)::int as goals_for,
      sum(tf.ga)::int as goals_against,
      (sum(tf.win) * 3 + sum(tf.draw))::int as points
    from team_fixtures tf
    group by tf.team_id, tf.league_id, tf.season_id
  ),

  forms as (
    select
      tf.team_id,
      left(
        string_agg(tf.res, '' order by tf.date desc, tf.fixture_id desc),
        p_form_matches
      ) as form
    from team_fixtures tf
    group by tf.team_id
  )

  select
    a.league_id,
    a.season_id,
    a.team_id,
    a.played,
    a.won,
    a.draw,
    a.lost,
    a.goals_for,
    a.goals_against,
    a.points,
    row_number() over (
      partition by a.league_id, a.season_id
      order by a.points desc, (a.goals_for - a.goals_against) desc, a.goals_for desc, a.team_id asc
    )::int as position,
    coalesce(fr.form, '') as form,
    jsonb_build_object(
      'rebuilt', true,
      'source', 'refresh_standings_for_context'
    ) as data,
    now() as last_updated
  from agg a
  left join forms fr
    on fr.team_id = a.team_id;

end;
$function$;;
