create index if not exists idx_team_ideal_formation_lineups_lookup
  on public.lineups (team_id, fixture_id, type_id, player_id);

create or replace function public.get_team_ideal_formation(
  p_team_id integer,
  p_scope_mode text default 'all',
  p_league_ids integer[] default null,
  p_single_league_id integer default null,
  p_single_season_id integer default null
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
    where
      case
        when pa.scope_mode = 'single' and pa.single_league_id is not null then
          al.league_id = pa.single_league_id
          and (pa.single_season_id is null or al.season_id = pa.single_season_id)
        when pa.scope_mode = 'all' and coalesce(cardinality(pa.league_ids), 0) > 0 then
          al.league_id = any(pa.league_ids)
        else true
      end
  ),
  scope_state as (
    select
      count(*)::integer as exact_count,
      (
        select pa.scope_mode = 'single'
          and pa.single_league_id is not null
          and pa.single_season_id is not null
        from params pa
      ) as can_relax_single_season
    from exact_scope_lineups
  ),
  effective_lineups as (
    select esl.*
    from exact_scope_lineups esl

    union all

    select al.*
    from all_lineups al
    cross join params pa
    cross join scope_state ss
    where ss.exact_count = 0
      and ss.can_relax_single_season
      and al.league_id = pa.single_league_id
  ),
  parsed_lineups as (
    select
      el.*,
      case
        when btrim(coalesce(el.formation_field, '')) ~ '^[0-9]+:[0-9]+$'
          then split_part(btrim(el.formation_field), ':', 1)::integer
        when btrim(coalesce(el.formation_field, '')) ~ '^.+#[0-9]+-[0-9]+$'
          then split_part(split_part(btrim(el.formation_field), '#', 2), '-', 1)::integer
        else null
      end as row_num,
      case
        when btrim(coalesce(el.formation_field, '')) ~ '^[0-9]+:[0-9]+$'
          then split_part(btrim(el.formation_field), ':', 2)::integer
        when btrim(coalesce(el.formation_field, '')) ~ '^.+#[0-9]+-[0-9]+$'
          then split_part(split_part(btrim(el.formation_field), '#', 2), '-', 2)::integer
        else null
      end as col_num
    from effective_lineups el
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
    (
      select ss.exact_count = 0 and ss.can_relax_single_season
      from scope_state ss
    ) as used_season_fallback
  from formation_value fv
  cross join positions_payload pp
  cross join sample_context sc;
$$;

comment on function public.get_team_ideal_formation(integer, text, integer[], integer, integer) is
  'Read model for team ideal formation. SQL filters scope, mirrors away coordinates, selects the most frequent formation signature, assigns players by position frequency without duplicate players, and returns factual position data only; localized placeholders and UI rendering remain in TypeScript.';

grant execute on function public.get_team_ideal_formation(integer, text, integer[], integer, integer) to anon;
grant execute on function public.get_team_ideal_formation(integer, text, integer[], integer, integer) to authenticated;
grant execute on function public.get_team_ideal_formation(integer, text, integer[], integer, integer) to service_role;
