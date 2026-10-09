create index if not exists idx_team_roster_team_coaches_scope
  on public.team_coaches (team_id, coach_id, active, start, "end", id);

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
  scope_season_source as (
    select
      coalesce(exact_season.starting_at, by_id_season.starting_at) as starting_at,
      coalesce(exact_season.ending_at, by_id_season.ending_at) as ending_at
    from requested_scope_pairs rsp
    left join public.seasons exact_season
      on exact_season.id = rsp.season_id
     and exact_season.league_id = rsp.league_id
    left join public.seasons by_id_season
      on by_id_season.id = rsp.season_id

    union all

    select
      coalesce(exact_season.starting_at, by_id_season.starting_at) as starting_at,
      coalesce(exact_season.ending_at, by_id_season.ending_at) as ending_at
    from normalized_args na
    left join public.seasons exact_season
      on exact_season.id = na.single_season_id
     and exact_season.league_id = na.single_league_id
    left join public.seasons by_id_season
      on by_id_season.id = na.single_season_id
    where na.single_season_id is not null
      and not exists (select 1 from requested_scope_pairs)
  ),
  scope_season_window as (
    select
      min(starting_at) filter (where starting_at is not null) as season_start,
      max(ending_at) filter (where ending_at is not null) as season_end,
      count(*) filter (where starting_at is not null or ending_at is not null) > 0 as has_scope_window
    from scope_season_source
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
  coach_candidates as (
    select
      team_coach.id::integer as team_coach_id,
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
      country.flag_image as country_flag_image,
      coalesce(
        team_coach.start,
        case
          when coalesce(team_coach.active, false) then
            min(team_coach.start) filter (where team_coach.start is not null)
              over (partition by team_coach.team_id, team_coach.coach_id)
          else null
        end
      ) as effective_start,
      coalesce(
        team_coach."end",
        case when coalesce(team_coach.active, false) then '9999-12-31'::date else null end
      ) as effective_end,
      coalesce(team_coach.active, false) as active
    from public.team_coaches team_coach
    join public.coaches coach
      on coach.id = team_coach.coach_id
    cross join normalized_args na
    left join public.countries country
      on country.id = coach.country_id
    where na.team_id is not null
      and team_coach.team_id = na.team_id
  ),
  coach_row as (
    select
      cc.coach_id,
      cc.display_name,
      cc.image_path,
      cc.country_name,
      cc.country_flag_image
    from coach_candidates cc
    cross join scope_season_window ssw
    where
      not coalesce(ssw.has_scope_window, false)
      or (
        (
          cc.effective_start is null
          or cc.effective_end is null
          or cc.effective_start <= cc.effective_end
        )
        and daterange(
          coalesce(cc.effective_start, '-infinity'::date),
          coalesce(cc.effective_end, 'infinity'::date),
          '[]'
        ) && daterange(
          coalesce(ssw.season_start, '-infinity'::date),
          coalesce(ssw.season_end, 'infinity'::date),
          '[]'
        )
      )
    order by
      cc.active desc,
      cc.effective_start desc nulls last,
      cc.team_coach_id desc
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
  'Season-aware read model for team roster. Uses league-season scope facts for players and selects the coach whose tenure overlaps the requested season window.';

grant execute on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) to anon;
grant execute on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) to authenticated;
grant execute on function public.get_team_roster(integer, text, integer[], integer, integer, jsonb) to service_role;

drop function if exists public.get_team_ideal_formation(integer, text, integer[], integer, integer);

create or replace function public.get_team_ideal_formation(
  p_team_id integer,
  p_scope_mode text default 'all',
  p_league_ids integer[] default null,
  p_single_league_id integer default null,
  p_single_season_id integer default null,
  p_scope_pairs jsonb default null
)
returns table (
  formation text,
  positions jsonb,
  sample_matches integer,
  formation_occurrences integer,
  used_season_fallback boolean
)
language sql
stable
set search_path = public
as $$
  with recursive params as (
    select
      case when p_team_id is not null and p_team_id > 0 then p_team_id else null end as team_id,
      case when lower(coalesce(p_scope_mode, 'all')) = 'single' then 'single' else 'all' end as scope_mode,
      p_league_ids as league_ids,
      case
        when p_single_league_id is not null and p_single_league_id > 0 then p_single_league_id
        else null
      end as single_league_id,
      case
        when p_single_season_id is not null and p_single_season_id > 0 then p_single_season_id
        else null
      end as single_season_id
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
  all_lineups as (
    select
      l.fixture_id::integer as fixture_id,
      l.team_id::integer as team_id,
      l.player_id::integer as player_id,
      l.type_id::integer as type_id,
      l.formation_field,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      p.display_name,
      p.jersey,
      p.image_path,
      coalesce(p.captain, false) as captain
    from public.lineups l
    cross join params pa
    left join public.fixtures f
      on f.id = l.fixture_id
    left join public.players p
      on p.id = l.player_id
    where pa.team_id is not null
      and l.team_id = pa.team_id
  ),
  exact_scope_lineups as (
    select al.*
    from all_lineups al
    cross join params pa
    cross join scope_pair_state sps
    where
      case
        when sps.has_scope_pairs then exists (
          select 1
          from requested_scope_pairs rsp
          where rsp.league_id = al.league_id
            and rsp.season_id = al.season_id
        )
        when pa.scope_mode = 'single' and pa.single_league_id is not null then
          al.league_id = pa.single_league_id
          and (pa.single_season_id is null or al.season_id = pa.single_season_id)
        when pa.scope_mode = 'all' and coalesce(cardinality(pa.league_ids), 0) > 0 then
          al.league_id = any(pa.league_ids)
        else true
      end
  ),
  parsed_lineups as (
    select
      esl.*,
      case
        when btrim(coalesce(esl.formation_field, '')) ~ '^[0-9]+:[0-9]+$'
          then split_part(btrim(esl.formation_field), ':', 1)::integer
        when btrim(coalesce(esl.formation_field, '')) ~ '^.+#[0-9]+-[0-9]+$'
          then split_part(split_part(btrim(esl.formation_field), '#', 2), '-', 1)::integer
        else null
      end as row_num,
      case
        when btrim(coalesce(esl.formation_field, '')) ~ '^[0-9]+:[0-9]+$'
          then split_part(btrim(esl.formation_field), ':', 2)::integer
        when btrim(coalesce(esl.formation_field, '')) ~ '^.+#[0-9]+-[0-9]+$'
          then split_part(split_part(btrim(esl.formation_field), '#', 2), '-', 2)::integer
        else null
      end as col_num
    from exact_scope_lineups esl
  ),
  starters as (
    select
      pl.fixture_id,
      pl.team_id,
      pl.player_id,
      pl.home_team_id,
      pl.away_team_id,
      pl.display_name,
      pl.jersey,
      pl.image_path,
      pl.captain,
      pl.row_num as row_num,
      pl.col_num as col_num
    from parsed_lineups pl
    where coalesce(pl.type_id, 0) = 11
      and pl.row_num is not null
      and pl.col_num is not null
      and pl.row_num >= 1
      and pl.col_num >= 1
  ),
  fixture_row_meta as (
    select
      s.fixture_id,
      s.row_num,
      max(s.col_num)::integer as max_col,
      bool_or(s.away_team_id is not null and s.team_id = s.away_team_id) as is_away
    from starters s
    group by s.fixture_id, s.row_num
  ),
  normalized_positions as (
    select
      s.fixture_id,
      s.team_id,
      s.player_id,
      s.display_name,
      s.jersey,
      s.image_path,
      s.captain,
      s.row_num,
      case
        when frm.is_away and frm.max_col >= 3 then frm.max_col + 1 - s.col_num
        else s.col_num
      end as col_num
    from starters s
    join fixture_row_meta frm
      on frm.fixture_id = s.fixture_id
     and frm.row_num = s.row_num
  ),
  fixture_positions as (
    select distinct
      np.fixture_id,
      np.row_num,
      np.col_num
    from normalized_positions np
  ),
  fixture_signatures as (
    select
      fp.fixture_id,
      string_agg(fp.row_num::text || ':' || fp.col_num::text, '|' order by fp.row_num, fp.col_num) as signature,
      jsonb_agg(
        jsonb_build_object('row', fp.row_num, 'col', fp.col_num)
        order by fp.row_num, fp.col_num
      ) as coords,
      count(*)::integer as position_count
    from fixture_positions fp
    group by fp.fixture_id
    having count(*) >= 11
  ),
  signature_groups as (
    select
      fs.signature,
      min(fs.fixture_id)::integer as min_fixture_id,
      count(*)::integer as occurrence_count,
      max(fs.position_count)::integer as position_count,
      array_agg(fs.fixture_id order by fs.fixture_id)::integer[] as fixture_ids
    from fixture_signatures fs
    group by fs.signature
  ),
  best_signature as (
    select
      sg.signature,
      sg.occurrence_count,
      sg.position_count,
      sg.fixture_ids,
      fs.coords
    from signature_groups sg
    join fixture_signatures fs
      on fs.signature = sg.signature
     and fs.fixture_id = sg.min_fixture_id
    order by sg.occurrence_count desc, sg.position_count desc, sg.min_fixture_id asc
    limit 1
  ),
  fallback_positions(position_index, row_num, col_num) as (
    values
      (1, 1, 1),
      (2, 2, 1),
      (3, 2, 2),
      (4, 2, 3),
      (5, 2, 4),
      (6, 3, 1),
      (7, 3, 2),
      (8, 3, 3),
      (9, 3, 4),
      (10, 4, 1),
      (11, 4, 2)
  ),
  signature_positions as (
    select
      row_number() over (order by coords."row", coords.col)::integer as position_index,
      coords."row" as row_num,
      coords.col as col_num
    from best_signature bs
    cross join lateral jsonb_to_recordset(bs.coords) as coords("row" integer, col integer)
  ),
  positions as (
    select sp.position_index, sp.row_num, sp.col_num
    from signature_positions sp
    where exists (select 1 from starters)

    union all

    select fp.position_index, fp.row_num, fp.col_num
    from fallback_positions fp
    where exists (select 1 from starters)
      and not exists (select 1 from best_signature)
  ),
  rows_for_counts as (
    select np.*
    from normalized_positions np
    where exists (
        select 1
        from best_signature bs
        where np.fixture_id = any(bs.fixture_ids)
      )
      or not exists (select 1 from best_signature)
  ),
  sample_context as (
    select count(distinct rfc.fixture_id)::integer as sample_matches
    from rows_for_counts rfc
  ),
  candidate_counts as (
    select
      rfc.row_num,
      rfc.col_num,
      rfc.player_id,
      count(*)::integer as occurrence_count,
      max(nullif(rfc.display_name, '')) as display_name,
      max(rfc.jersey) as jersey,
      max(rfc.image_path) as image_path,
      bool_or(rfc.captain) as is_captain
    from rows_for_counts rfc
    group by rfc.row_num, rfc.col_num, rfc.player_id
  ),
  position_top_counts as (
    select
      p.position_index,
      p.row_num,
      p.col_num,
      coalesce(max(cc.occurrence_count), 0)::integer as top_count
    from positions p
    left join candidate_counts cc
      on cc.row_num = p.row_num
     and cc.col_num = p.col_num
    group by p.position_index, p.row_num, p.col_num
  ),
  ordered_positions as (
    select
      row_number() over (order by ptc.top_count desc, ptc.row_num, ptc.col_num)::integer as assignment_step,
      ptc.position_index,
      ptc.row_num,
      ptc.col_num
    from position_top_counts ptc
  ),
  assignments(
    assignment_step,
    used_player_ids,
    position_index,
    row_num,
    col_num,
    player_id,
    display_name,
    jersey,
    image_path,
    is_captain,
    occurrence_count
  ) as (
    select
      0::integer,
      array[]::integer[],
      null::integer,
      null::integer,
      null::integer,
      null::integer,
      null::text,
      null::text,
      null::text,
      false,
      0::integer

    union all

    select
      op.assignment_step,
      case
        when candidate.player_id is null then assignments.used_player_ids
        else assignments.used_player_ids || candidate.player_id
      end,
      op.position_index,
      op.row_num,
      op.col_num,
      candidate.player_id,
      candidate.display_name,
      candidate.jersey,
      candidate.image_path,
      coalesce(candidate.is_captain, false),
      coalesce(candidate.occurrence_count, 0)
    from assignments
    join ordered_positions op
      on op.assignment_step = assignments.assignment_step + 1
    left join lateral (
      select cc.*
      from candidate_counts cc
      where cc.row_num = op.row_num
        and cc.col_num = op.col_num
        and not (cc.player_id = any(assignments.used_player_ids))
      order by cc.occurrence_count desc, cc.player_id asc
      limit 1
    ) candidate on true
  ),
  positions_payload as (
    select
      coalesce(
        jsonb_agg(
          jsonb_build_object(
            'player_id', a.player_id,
            'display_name', a.display_name,
            'jersey', a.jersey,
            'image_path', a.image_path,
            'team_id', pa.team_id,
            'row', a.row_num,
            'col', a.col_num,
            'is_captain', a.is_captain,
            'occurrence_count', a.occurrence_count,
            'occurrence_percentage',
              case
                when sc.sample_matches > 0
                  then round((a.occurrence_count::numeric / sc.sample_matches::numeric) * 100, 2)
                else 0
              end
          )
          order by a.position_index
        ) filter (where a.assignment_step > 0),
        '[]'::jsonb
      ) as positions
    from assignments a
    cross join params pa
    cross join sample_context sc
  ),
  formation_rows as (
    select
      p.row_num,
      count(*)::integer as row_count
    from positions p
    where p.row_num > 1
    group by p.row_num
  ),
  formation_value as (
    select coalesce(string_agg(fr.row_count::text, '-' order by fr.row_num), '') as formation_text
    from formation_rows fr
  )
  select
    fv.formation_text as formation,
    pp.positions,
    sc.sample_matches,
    coalesce((select bs.occurrence_count from best_signature bs limit 1), 0)::integer as formation_occurrences,
    false as used_season_fallback
  from formation_value fv
  cross join positions_payload pp
  cross join sample_context sc;
$$;

comment on function public.get_team_ideal_formation(integer, text, integer[], integer, integer, jsonb) is
  'Read model for team ideal formation. Filters exact league-season scope pairs when provided, mirrors away coordinates, selects the most frequent formation signature, and assigns players by position frequency without duplicate players.';

grant execute on function public.get_team_ideal_formation(integer, text, integer[], integer, integer, jsonb) to anon;
grant execute on function public.get_team_ideal_formation(integer, text, integer[], integer, integer, jsonb) to authenticated;
grant execute on function public.get_team_ideal_formation(integer, text, integer[], integer, integer, jsonb) to service_role;;
