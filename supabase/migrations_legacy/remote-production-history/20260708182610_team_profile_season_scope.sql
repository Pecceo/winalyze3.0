create or replace function public.get_team_header(
  p_team_id integer
)
returns table (
  team jsonb,
  competition_options jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_team_id is not null and p_team_id > 0 then p_team_id else null end as team_id
  ),
  team_row as (
    select
      t.id,
      t.name,
      t.logo,
      t.founded,
      t.city,
      t.venue_name,
      t.venue_capacity,
      t.league_id,
      country.name as country_name,
      country.flag_image as country_flag_image,
      colors.primary_color,
      colors.secondary_color,
      colors.text_color
    from public.teams t
    cross join normalized_args na
    left join public.countries country
      on country.id = t.country
    left join public.team_colors colors
      on colors.id = t.id
    where na.team_id is not null
      and t.id = na.team_id
  ),
  option_source as (
    select distinct
      lt.league_id::integer as league_id,
      lt.season_id::integer as season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      season.name as season_name,
      season.starting_at as season_starting_at,
      season.ending_at as season_ending_at,
      (coalesce(season.current, false) or lt.season_id = league.current_season_id) as is_current_season
    from public.league_teams lt
    cross join normalized_args na
    join public.leagues league
      on league.id = lt.league_id
    left join public.seasons season
      on season.id = lt.season_id
      and season.league_id = lt.league_id
    where na.team_id is not null
      and lt.team_id = na.team_id
      and lt.league_id <> 1371
      and lt.league_id is not null
      and lt.season_id is not null
  ),
  fallback_option as (
    select
      league.id::integer as league_id,
      league.current_season_id::integer as season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      season.name as season_name,
      season.starting_at as season_starting_at,
      season.ending_at as season_ending_at,
      (coalesce(season.current, false) or league.current_season_id = season.id) as is_current_season
    from team_row tr
    join public.leagues league
      on league.id = tr.league_id
    left join public.seasons season
      on season.id = league.current_season_id
      and season.league_id = league.id
    where tr.league_id is not null
      and tr.league_id <> 1371
      and league.current_season_id is not null
      and not exists (select 1 from option_source)
    limit 1
  ),
  options_union as (
    select * from option_source
    union all
    select * from fallback_option
  ),
  ranked_standings as (
    select
      ou.league_id as option_league_id,
      ou.season_id as option_season_id,
      s.team_id,
      coalesce(
        s.position,
        row_number() over (
          partition by ou.league_id, coalesce(ou.season_id, -1)
          order by
            coalesce(s.points, 0) desc,
            (coalesce(s.goals_for, 0) - coalesce(s.goals_against, 0)) desc,
            coalesce(st.name, '') asc
        )::integer
      ) as standing_position
    from options_union ou
    join public.standings s
      on s.league_id = ou.league_id
     and s.season_id = ou.season_id
    left join public.teams st
      on st.id = s.team_id
  ),
  options_with_rank as (
    select
      ou.*,
      rs.standing_position,
      case lower(coalesce(ou.sub_type, ''))
        when 'domestic' then 0
        when 'domestic_cup' then 1
        else 2
      end as type_priority
    from options_union ou
    left join ranked_standings rs
      on rs.option_league_id = ou.league_id
     and rs.option_season_id = ou.season_id
     and rs.team_id = (select id from team_row limit 1)
  )
  select
    jsonb_build_object(
      'id', tr.id,
      'name', tr.name,
      'logo', tr.logo,
      'founded', tr.founded,
      'city', tr.city,
      'venue_name', tr.venue_name,
      'venue_capacity', tr.venue_capacity,
      'league_id', tr.league_id,
      'leagueName', null,
      'leaguePosition', null,
      'primaryColor', tr.primary_color,
      'secondaryColor', tr.secondary_color,
      'textColor', tr.text_color,
      'country',
        case
          when tr.country_name is null and tr.country_flag_image is null then null
          else jsonb_build_object(
            'name', tr.country_name,
            'flag_image', tr.country_flag_image
          )
        end
    ) as team,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'leagueId', owr.league_id,
            'leagueName', coalesce(nullif(btrim(owr.league_name), ''), 'League ' || owr.league_id::text),
            'seasonId', owr.season_id,
            'seasonName', coalesce(owr.season_name, owr.current_season_name),
            'subType', owr.sub_type,
            'leaguePosition', owr.standing_position,
            'isCurrentSeason', owr.is_current_season,
            'startingAt', owr.season_starting_at,
            'endingAt', owr.season_ending_at
          )
          order by
            owr.type_priority asc,
            owr.league_name asc,
            owr.is_current_season desc,
            owr.season_starting_at desc nulls last,
            owr.season_id desc nulls last
        )
        from options_with_rank owr
      ),
      '[]'::jsonb
    ) as competition_options
  from team_row tr;
$$;

comment on function public.get_team_header(integer) is
  'Read model for team route header. Returns all visible competition-season options for season-scoped team profile filtering.';

grant execute on function public.get_team_header(integer) to anon;
grant execute on function public.get_team_header(integer) to authenticated;
grant execute on function public.get_team_header(integer) to service_role;

create or replace function public.get_team_roster(
  p_team_id integer,
  p_scope_mode text,
  p_league_ids integer[],
  p_single_league_id integer,
  p_single_season_id integer,
  p_scope_pairs jsonb
)
returns table (
  players jsonb,
  coach jsonb,
  data_completeness jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_team_id is not null and p_team_id > 0 then p_team_id else null end as team_id,
      case when lower(coalesce(p_scope_mode, 'all')) = 'single' then 'single' else 'all' end as scope_mode,
      case when p_single_league_id is not null and p_single_league_id > 0 then p_single_league_id else null end as single_league_id,
      case when p_single_season_id is not null and p_single_season_id > 0 then p_single_season_id else null end as single_season_id,
      array(
        select distinct requested.league_id
        from unnest(coalesce(p_league_ids, array[]::integer[])) as requested(league_id)
        where requested.league_id is not null
          and requested.league_id > 0
      ) as league_ids
  ),
  requested_scope_pairs as (
    select distinct
      pair.league_id,
      pair.season_id
    from jsonb_to_recordset(coalesce(p_scope_pairs, '[]'::jsonb)) as pair(
      league_id integer,
      season_id integer
    )
    where pair.league_id is not null
      and pair.league_id > 0
      and pair.season_id is not null
      and pair.season_id > 0
  ),
  scope_pair_state as (
    select exists (select 1 from requested_scope_pairs) as has_scope_pairs
  ),
  scope_current_state as (
    select
      case
        when sps.has_scope_pairs then exists (
          select 1
          from requested_scope_pairs rsp
          join public.leagues league
            on league.id = rsp.league_id
          left join public.seasons season
            on season.id = rsp.season_id
            and season.league_id = rsp.league_id
          where coalesce(season.current, false)
            or league.current_season_id = rsp.season_id
        )
        when na.scope_mode = 'single' and na.single_season_id is not null then exists (
          select 1
          from public.leagues league
          left join public.seasons season
            on season.id = na.single_season_id
            and season.league_id = na.single_league_id
          where league.id = na.single_league_id
            and (
              coalesce(season.current, false)
              or league.current_season_id = na.single_season_id
            )
        )
        else true
      end as allow_current_roster_fallback
    from normalized_args na
    cross join scope_pair_state sps
  ),
  scoped_player_ids as (
    select distinct pgs.player_id::integer as player_id
    from public.player_general_stats pgs
    cross join normalized_args na
    cross join scope_pair_state sps
    where na.team_id is not null
      and pgs.team_id = na.team_id
      and (
        (
          sps.has_scope_pairs
          and exists (
            select 1
            from requested_scope_pairs rsp
            where rsp.league_id = pgs.league_id
              and rsp.season_id = pgs.season_id
          )
        )
        or (
          not sps.has_scope_pairs
          and (
            (
              na.scope_mode = 'single'
              and (na.single_league_id is null or pgs.league_id = na.single_league_id)
              and (na.single_season_id is null or pgs.season_id = na.single_season_id)
            )
            or (
              na.scope_mode <> 'single'
              and (
                coalesce(array_length(na.league_ids, 1), 0) = 0
                or pgs.league_id = any(na.league_ids)
              )
            )
          )
        )
      )

    union

    select distinct l.player_id::integer as player_id
    from public.lineups l
    join public.fixtures f
      on f.id = l.fixture_id
    cross join normalized_args na
    cross join scope_pair_state sps
    where na.team_id is not null
      and l.team_id = na.team_id
      and l.player_id is not null
      and (
        (
          sps.has_scope_pairs
          and exists (
            select 1
            from requested_scope_pairs rsp
            where rsp.league_id = f.league_id
              and rsp.season_id = f.season_id
          )
        )
        or (
          not sps.has_scope_pairs
          and (
            (
              na.scope_mode = 'single'
              and (na.single_league_id is null or f.league_id = na.single_league_id)
              and (na.single_season_id is null or f.season_id = na.single_season_id)
            )
            or (
              na.scope_mode <> 'single'
              and (
                coalesce(array_length(na.league_ids, 1), 0) = 0
                or f.league_id = any(na.league_ids)
              )
            )
          )
        )
      )

    union

    select distinct psm.player_id::integer as player_id
    from public.player_stats_match psm
    join public.fixtures f
      on f.id = psm.fixture_id
    cross join normalized_args na
    cross join scope_pair_state sps
    where na.team_id is not null
      and psm.player_team_id = na.team_id
      and psm.player_id is not null
      and (
        (
          sps.has_scope_pairs
          and exists (
            select 1
            from requested_scope_pairs rsp
            where rsp.league_id = f.league_id
              and rsp.season_id = f.season_id
          )
        )
        or (
          not sps.has_scope_pairs
          and (
            (
              na.scope_mode = 'single'
              and (na.single_league_id is null or f.league_id = na.single_league_id)
              and (na.single_season_id is null or f.season_id = na.single_season_id)
            )
            or (
              na.scope_mode <> 'single'
              and (
                coalesce(array_length(na.league_ids, 1), 0) = 0
                or f.league_id = any(na.league_ids)
              )
            )
          )
        )
      )
  ),
  effective_player_ids as (
    select player_id
    from scoped_player_ids

    union

    select p.id::integer as player_id
    from public.players p
    cross join normalized_args na
    cross join scope_current_state scs
    where na.team_id is not null
      and p.team_id = na.team_id
      and scs.allow_current_roster_fallback
      and not exists (select 1 from scoped_player_ids)
  ),
  player_rows as (
    select
      p.id::integer as player_id,
      p.display_name as display_name,
      p.image_path as image_path,
      p.jersey as jersey,
      p.captain as captain,
      p.country_id::integer as country_id,
      country.name as country_name,
      country.flag_image as country_flag_image,
      p.position_id::integer as position_id,
      position_type.name as position_name,
      p.detailed_position_id::integer as detailed_position_id,
      detailed_position_type.name as detailed_position_name,
      case upper(btrim(coalesce(position_type.name, '')))
        when 'GK' then 'Goalkeeper'
        when 'GOALKEEPER' then 'Goalkeeper'
        when 'D' then 'Defender'
        when 'DEF' then 'Defender'
        when 'DEFENDER' then 'Defender'
        when 'M' then 'Midfielder'
        when 'MID' then 'Midfielder'
        when 'MIDFIELDER' then 'Midfielder'
        when 'F' then 'Attacker'
        when 'ATT' then 'Attacker'
        when 'ATTACKER' then 'Attacker'
        else null
      end as role
    from effective_player_ids epi
    join public.players p
      on p.id = epi.player_id
    left join public.countries country
      on country.id = p.country_id
    left join public.type position_type
      on position_type.id = p.position_id
    left join public.type detailed_position_type
      on detailed_position_type.id = p.detailed_position_id
    order by p.position_id asc nulls last, p.id asc
    limit 100
  ),
  coach_row as (
    select
      coach.id::integer as coach_id,
      nullif(
        btrim(
          coalesce(
            nullif(coach.display_name, ''),
            nullif(coach.common_name, ''),
            nullif(coach.name, ''),
            nullif(btrim(concat_ws(' ', coach.firstname, coach.lastname)), '')
          )
        ),
        ''
      ) as display_name,
      coach.image_path as image_path,
      country.name as country_name,
      country.flag_image as country_flag_image
    from public.team_coaches team_coach
    join public.coaches coach
      on coach.id = team_coach.coach_id
    cross join normalized_args na
    left join public.countries country
      on country.id = coach.country_id
    where na.team_id is not null
      and team_coach.team_id = na.team_id
    order by team_coach.active desc, team_coach.start desc nulls last, team_coach.id desc
    limit 1
  ),
  coach_payload as (
    select
      case
        when cr.coach_id is null or cr.display_name is null then null
        else jsonb_build_object(
          'id', cr.coach_id,
          'display_name', cr.display_name,
          'image_path', cr.image_path,
          'country',
            case
              when cr.country_name is null and cr.country_flag_image is null then null
              else jsonb_build_object(
                'name', cr.country_name,
                'flag_image', cr.country_flag_image
              )
            end
        )
      end as item
    from coach_row cr
  )
  select
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', pr.player_id,
            'display_name', coalesce(pr.display_name, ''),
            'image_path', pr.image_path,
            'jersey', pr.jersey,
            'captain', pr.captain,
            'role', pr.role,
            'position',
              case
                when pr.position_id is null then null
                else jsonb_build_object(
                  'id', pr.position_id,
                  'name', pr.position_name
                )
              end,
            'detailed_position',
              case
                when pr.detailed_position_id is null then null
                else jsonb_build_object(
                  'id', pr.detailed_position_id,
                  'name', pr.detailed_position_name
                )
              end,
            'country',
              case
                when pr.country_id is null then null
                when pr.country_name is null and pr.country_flag_image is null then null
                else jsonb_build_object(
                  'name', pr.country_name,
                  'flag_image', pr.country_flag_image
                )
              end
          )
          order by pr.position_id asc nulls last, pr.player_id asc
        )
        from player_rows pr
      ),
      '[]'::jsonb
    ) as players,
    (select cp.item from coach_payload cp limit 1) as coach,
    jsonb_build_object(
      'player_count', (select count(*)::integer from player_rows),
      'missing_country_count',
        (
          select count(*)::integer
          from player_rows pr
          where pr.country_id is null
            or (pr.country_name is null and pr.country_flag_image is null)
        ),
      'missing_position_count',
        (
          select count(*)::integer
          from player_rows pr
          where pr.position_id is null
            or pr.position_name is null
        ),
      'has_coach', coalesce((select cp.item is not null from coach_payload cp limit 1), false)
    ) as data_completeness;
$$;

comment on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) is
  'Season-aware read model for team roster. Uses league-season scope facts and only falls back to current squad for current/legacy scopes.';

grant execute on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) to anon;
grant execute on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) to authenticated;
grant execute on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) to service_role;;
