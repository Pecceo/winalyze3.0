create or replace function public.get_team_roster(
  p_team_id integer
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
      case
        when p_team_id is not null and p_team_id > 0 then p_team_id
        else null
      end as team_id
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
    from public.players p
    cross join normalized_args na
    left join public.countries country
      on country.id = p.country_id
    left join public.type position_type
      on position_type.id = p.position_id
    left join public.type detailed_position_type
      on detailed_position_type.id = p.detailed_position_id
    where na.team_id is not null
      and p.team_id = na.team_id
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

comment on function public.get_team_roster(integer) is
  'Read model for team roster. Returns players with country, position and detailed position facts, the selected coach, and data completeness counts; filtering, labels, and UI rendering remain in TypeScript.';

grant execute on function public.get_team_roster(integer) to anon;
grant execute on function public.get_team_roster(integer) to authenticated;
grant execute on function public.get_team_roster(integer) to service_role;;
