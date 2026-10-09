-- Repair stored-function contracts confirmed broken by runtime probes against the
-- consolidated production schema. Temporary-table lint findings are intentionally
-- unchanged because rollback-safe execution proved those functions work at runtime.
CREATE OR REPLACE FUNCTION public.get_match_ai_context(p_fixture_id integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  -- info base fixture
  v_fixture record;
  v_home_team_id integer;
  v_away_team_id integer;
  v_league_id   integer;
  v_season_id   integer;
  v_referee_id  integer;

  -- blocchi JSON
  j_home jsonb;
  j_away jsonb;
  j_standings jsonb;
  j_referee jsonb;
  j_h2h_direct jsonb;
  j_similar_matchups jsonb;

  -- per squadre simili
  v_away_def_shots numeric;
  v_home_att_shots numeric;
begin
  ---------------------------------------------------------------------------
  -- 1) FIXTURE + LEGA
  ---------------------------------------------------------------------------
  select
    f.id,
    f.date,
    f.league_id,
    f.season_id,
    f.home_team_id,
    f.away_team_id,
    f.round,
    f.referee_id,
    f.score_home,
    f.score_away,
    f.status,
    l.name as league_name
  into v_fixture
  from fixtures f
  left join leagues l on l.id = f.league_id
  where f.id = p_fixture_id;

  if not found then
    raise exception 'Fixture % non trovata', p_fixture_id;
  end if;

  v_home_team_id := v_fixture.home_team_id;
  v_away_team_id := v_fixture.away_team_id;
  v_league_id    := v_fixture.league_id;
  v_season_id    := v_fixture.season_id;
  v_referee_id   := v_fixture.referee_id;

  ---------------------------------------------------------------------------
  -- 2) BLOCCO HOME
  --    Usa team_general_stats, team_home_stats, team_away_stats,
  --    team_last5_*, team_last10_*
  ---------------------------------------------------------------------------
  select jsonb_build_object(
    'team', jsonb_build_object(
      'id',   t.id,
      'name', t.name
    ),
    'general',        to_jsonb(general),
    'home',           to_jsonb(th),
    'away',           to_jsonb(ta),
    'last5_general',  to_jsonb(l5g),
    'last5_home',     to_jsonb(l5h),
    'last5_away',     to_jsonb(l5a),
    'last10_general', to_jsonb(l10g),
    'last10_home',    to_jsonb(l10h),
    'last10_away',    to_jsonb(l10a)
  )
  into j_home
  from teams t
  left join team_general_stats        as general on general.team_id = t.id and general.league_id = v_league_id and general.season_id = v_season_id
  left join team_home_stats           as th      on th.team_id      = t.id and th.league_id      = v_league_id and th.season_id      = v_season_id
  left join team_away_stats           as ta      on ta.team_id      = t.id and ta.league_id      = v_league_id and ta.season_id      = v_season_id
  left join team_last5_general_stats  as l5g     on l5g.team_id     = t.id and l5g.league_id     = v_league_id and l5g.season_id     = v_season_id
  left join team_last5_home_stats     as l5h     on l5h.team_id     = t.id and l5h.league_id     = v_league_id and l5h.season_id     = v_season_id
  left join team_last5_away_stats     as l5a     on l5a.team_id     = t.id and l5a.league_id     = v_league_id and l5a.season_id     = v_season_id
  left join team_last10_general_stats as l10g    on l10g.team_id    = t.id and l10g.league_id    = v_league_id and l10g.season_id    = v_season_id
  left join team_last10_home_stats    as l10h    on l10h.team_id    = t.id and l10h.league_id    = v_league_id and l10h.season_id    = v_season_id
  left join team_last10_away_stats    as l10a    on l10a.team_id    = t.id and l10a.league_id    = v_league_id and l10a.season_id    = v_season_id
  where t.id = v_home_team_id;

  ---------------------------------------------------------------------------
  -- 3) BLOCCO AWAY
  ---------------------------------------------------------------------------
  select jsonb_build_object(
    'team', jsonb_build_object(
      'id',   t.id,
      'name', t.name
    ),
    'general',        to_jsonb(general),
    'home',           to_jsonb(th),
    'away',           to_jsonb(ta),
    'last5_general',  to_jsonb(l5g),
    'last5_home',     to_jsonb(l5h),
    'last5_away',     to_jsonb(l5a),
    'last10_general', to_jsonb(l10g),
    'last10_home',    to_jsonb(l10h),
    'last10_away',    to_jsonb(l10a)
  )
  into j_away
  from teams t
  left join team_general_stats        as general on general.team_id = t.id and general.league_id = v_league_id and general.season_id = v_season_id
  left join team_home_stats           as th      on th.team_id      = t.id and th.league_id      = v_league_id and th.season_id      = v_season_id
  left join team_away_stats           as ta      on ta.team_id      = t.id and ta.league_id      = v_league_id and ta.season_id      = v_season_id
  left join team_last5_general_stats  as l5g     on l5g.team_id     = t.id and l5g.league_id     = v_league_id and l5g.season_id     = v_season_id
  left join team_last5_home_stats     as l5h     on l5h.team_id     = t.id and l5h.league_id     = v_league_id and l5h.season_id     = v_season_id
  left join team_last5_away_stats     as l5a     on l5a.team_id     = t.id and l5a.league_id     = v_league_id and l5a.season_id     = v_season_id
  left join team_last10_general_stats as l10g    on l10g.team_id    = t.id and l10g.league_id    = v_league_id and l10g.season_id    = v_season_id
  left join team_last10_home_stats    as l10h    on l10h.team_id    = t.id and l10h.league_id    = v_league_id and l10h.season_id    = v_season_id
  left join team_last10_away_stats    as l10a    on l10a.team_id    = t.id and l10a.league_id    = v_league_id and l10a.season_id    = v_season_id
  where t.id = v_away_team_id;

  ---------------------------------------------------------------------------
  -- 4) STANDINGS (tabella public.standings)
  ---------------------------------------------------------------------------
  select jsonb_build_object(
    'home', jsonb_build_object(
      'team_id', s_home.team_id,
      'points',  s_home.points,
      'form',    s_home.form
    ),
    'away', jsonb_build_object(
      'team_id', s_away.team_id,
      'points',  s_away.points,
      'form',    s_away.form
    )
  )
  into j_standings
  from standings s_home
  left join standings s_away
    on s_away.league_id = s_home.league_id
   and s_away.season_id = s_home.season_id
   and s_away.team_id   = v_away_team_id
  where s_home.league_id = v_league_id
    and s_home.season_id = v_season_id
    and s_home.team_id   = v_home_team_id;

  if j_standings is null then
    j_standings := jsonb_build_object(
      'home', null,
      'away', null
    );
  end if;

  ---------------------------------------------------------------------------
  -- 5) ARBITRO (referee_statistics + referee_team_statistics)
  ---------------------------------------------------------------------------
  if v_referee_id is not null then
    j_referee :=
      jsonb_build_object(
        'referee_id', v_referee_id,
        'overall', (
          select to_jsonb(rs)
          from referee_statistics rs
          where rs.referee_id = v_referee_id
        ),
        'home_vs_ref', (
          select to_jsonb(rts)
          from referee_team_statistics rts
          where rts.referee_id = v_referee_id
            and rts.team_id    = v_home_team_id
        ),
        'away_vs_ref', (
          select to_jsonb(rts)
          from referee_team_statistics rts
          where rts.referee_id = v_referee_id
            and rts.team_id    = v_away_team_id
        )
      );
  else
    j_referee := null;
  end if;

  ---------------------------------------------------------------------------
  -- 6) H2H DIRETTI (stessa lega+stagione)
  --    Usa fixtures + match_statistics
  ---------------------------------------------------------------------------
  select
    jsonb_build_object(
      'matches_count', count(*)::int,
      'home_wins', sum(
        case
          when f.home_team_id = v_home_team_id and f.score_home > f.score_away then 1
          when f.away_team_id = v_home_team_id and f.score_away > f.score_home then 1
          else 0
        end
      )::int,
      'draws', sum(
        case when f.score_home = f.score_away then 1 else 0 end
      )::int,
      'away_wins', sum(
        case
          when f.home_team_id = v_away_team_id and f.score_home > f.score_away then 1
          when f.away_team_id = v_away_team_id and f.score_away > f.score_home then 1
          else 0
        end
      )::int,

      -- tiri totali medi
      'home_avg_shots_for', avg(
        case
          when f.home_team_id = v_home_team_id then ms.shots_home::numeric
          when f.away_team_id = v_home_team_id then ms.shots_away::numeric
          else null
        end
      ),
      'away_avg_shots_for', avg(
        case
          when f.home_team_id = v_away_team_id then ms.shots_home::numeric
          when f.away_team_id = v_away_team_id then ms.shots_away::numeric
          else null
        end
      ),

      -- tiri in porta medi
      'home_avg_shots_on_target_for', avg(
        case
          when f.home_team_id = v_home_team_id then ms.shots_on_target_home::numeric
          when f.away_team_id = v_home_team_id then ms.shots_on_target_away::numeric
          else null
        end
      ),
      'away_avg_shots_on_target_for', avg(
        case
          when f.home_team_id = v_away_team_id then ms.shots_on_target_home::numeric
          when f.away_team_id = v_away_team_id then ms.shots_on_target_away::numeric
          else null
        end
      ),

      -- corner medi
      'home_avg_corners_for', avg(
        case
          when f.home_team_id = v_home_team_id then ms.corners_home::numeric
          when f.away_team_id = v_home_team_id then ms.corners_away::numeric
          else null
        end
      ),
      'away_avg_corners_for', avg(
        case
          when f.home_team_id = v_away_team_id then ms.corners_home::numeric
          when f.away_team_id = v_away_team_id then ms.corners_away::numeric
          else null
        end
      ),

      -- falli medi commessi
      'home_avg_fouls_for', avg(
        case
          when f.home_team_id = v_home_team_id then ms.fouls_home::numeric
          when f.away_team_id = v_home_team_id then ms.fouls_away::numeric
          else null
        end
      ),
      'away_avg_fouls_for', avg(
        case
          when f.home_team_id = v_away_team_id then ms.fouls_home::numeric
          when f.away_team_id = v_away_team_id then ms.fouls_away::numeric
          else null
        end
      )
    )
  into j_h2h_direct
  from fixtures f
  join match_statistics ms on ms.fixture_id = f.id
  where f.league_id = v_league_id
    and f.season_id = v_season_id
    and (
      (f.home_team_id = v_home_team_id and f.away_team_id = v_away_team_id) or
      (f.home_team_id = v_away_team_id and f.away_team_id = v_home_team_id)
    );

  if j_h2h_direct is null then
    j_h2h_direct := jsonb_build_object('matches_count', 0);
  end if;

  ---------------------------------------------------------------------------
  -- 7) SQUADRE SIMILI (basato su team_general_stats)
  --    home_vs_similar_defence:
  --      squadre che concedono tiri simili all'AWAY
  --    away_vs_similar_attack:
  --      squadre che producono tiri simili all'HOME
  ---------------------------------------------------------------------------

  -- valori di riferimento
  select avg_shots_against
  into v_away_def_shots
  from team_general_stats
  where team_id   = v_away_team_id
    and league_id = v_league_id
    and season_id = v_season_id;

  select avg_shots_for
  into v_home_att_shots
  from team_general_stats
  where team_id   = v_home_team_id
    and league_id = v_league_id
    and season_id = v_season_id;

  with
  -- squadre che difendono in modo simile all'AWAY (per tiri concessi)
  similar_def_teams as (
    select tgs.team_id
    from team_general_stats tgs
    where tgs.league_id = v_league_id
      and tgs.season_id = v_season_id
      and tgs.team_id <> v_away_team_id
      and v_away_def_shots is not null
      and tgs.avg_shots_against between v_away_def_shots - 1.5 and v_away_def_shots + 1.5
  ),
  home_vs_sim_def as (
    select
      count(*)::int as matches_count,
      avg(
        case
          when f.home_team_id = v_home_team_id then ms.shots_home::numeric
          when f.away_team_id = v_home_team_id then ms.shots_away::numeric
          else null
        end
      ) as avg_shots_for,
      avg(
        case
          when f.home_team_id = v_home_team_id then ms.shots_on_target_home::numeric
          when f.away_team_id = v_home_team_id then ms.shots_on_target_away::numeric
          else null
        end
      ) as avg_shots_on_target_for,
      avg(
        case
          when f.home_team_id = v_home_team_id then ms.corners_home::numeric
          when f.away_team_id = v_home_team_id then ms.corners_away::numeric
          else null
        end
      ) as avg_corners_for,
      avg(
        case
          when f.home_team_id = v_home_team_id then ms.fouls_home::numeric
          when f.away_team_id = v_home_team_id then ms.fouls_away::numeric
          else null
        end
      ) as avg_fouls_for,
      avg(
        case
          when f.home_team_id = v_home_team_id and f.score_home > f.score_away then 1
          when f.away_team_id = v_home_team_id and f.score_away > f.score_home then 1
          else 0
        end
      ) as win_rate
    from fixtures f
    join match_statistics ms on ms.fixture_id = f.id
    join similar_def_teams sdt
      on (f.home_team_id = sdt.team_id or f.away_team_id = sdt.team_id)
    where f.league_id = v_league_id
      and f.season_id = v_season_id
      and (f.home_team_id = v_home_team_id or f.away_team_id = v_home_team_id)
  ),

  -- squadre che attaccano in modo simile all'HOME (per tiri fatti)
  similar_att_teams as (
    select tgs.team_id
    from team_general_stats tgs
    where tgs.league_id = v_league_id
      and tgs.season_id = v_season_id
      and tgs.team_id <> v_home_team_id
      and v_home_att_shots is not null
      and tgs.avg_shots_for between v_home_att_shots - 1.5 and v_home_att_shots + 1.5
  ),
  away_vs_sim_att as (
    select
      count(*)::int as matches_count,
      avg(
        case
          when f.home_team_id = v_away_team_id then ms.shots_home::numeric
          when f.away_team_id = v_away_team_id then ms.shots_away::numeric
          else null
        end
      ) as avg_shots_conceded,
      avg(
        case
          when f.home_team_id = v_away_team_id then ms.shots_on_target_home::numeric
          when f.away_team_id = v_away_team_id then ms.shots_on_target_away::numeric
          else null
        end
      ) as avg_shots_on_target_conceded,
      avg(
        case
          when f.home_team_id = v_away_team_id then ms.corners_home::numeric
          when f.away_team_id = v_away_team_id then ms.corners_away::numeric
          else null
        end
      ) as avg_corners_conceded,
      avg(
        case
          when f.home_team_id = v_away_team_id then ms.fouls_home::numeric
          when f.away_team_id = v_away_team_id then ms.fouls_away::numeric
          else null
        end
      ) as avg_fouls_conceded,
      avg(
        case
          when f.home_team_id = v_away_team_id and f.score_home > f.score_away then 1
          when f.away_team_id = v_away_team_id and f.score_away > f.score_home then 1
          else 0
        end
      ) as win_rate_for_away_team
    from fixtures f
    join match_statistics ms on ms.fixture_id = f.id
    join similar_att_teams sat
      on (f.home_team_id = sat.team_id or f.away_team_id = sat.team_id)
    where f.league_id = v_league_id
      and f.season_id = v_season_id
      and (f.home_team_id = v_away_team_id or f.away_team_id = v_away_team_id)
  )
  select jsonb_build_object(
    'home_vs_similar_defence', (
      select jsonb_build_object(
        'description', 'Squadre che concedono tiri simili all'' avversaria odierna',
        'matches_count', coalesce(h.matches_count, 0),
        'avg_shots_for', h.avg_shots_for,
        'avg_shots_on_target_for', h.avg_shots_on_target_for,
        'avg_corners_for', h.avg_corners_for,
        'avg_fouls_for', h.avg_fouls_for,
        'win_rate', h.win_rate
      )
      from home_vs_sim_def h
    ),
    'away_vs_similar_attack', (
      select jsonb_build_object(
        'description', 'Squadre che producono tiri simili all''avversaria odierna',
        'matches_count', coalesce(a.matches_count, 0),
        'avg_shots_conceded', a.avg_shots_conceded,
        'avg_shots_on_target_conceded', a.avg_shots_on_target_conceded,
        'avg_corners_conceded', a.avg_corners_conceded,
        'avg_fouls_conceded', a.avg_fouls_conceded,
        'win_rate_for_away_team', a.win_rate_for_away_team
      )
      from away_vs_sim_att a
    )
  )
  into j_similar_matchups;

  if j_similar_matchups is null then
    j_similar_matchups := jsonb_build_object(
      'home_vs_similar_defence', null,
      'away_vs_similar_attack', null
    );
  end if;

  ---------------------------------------------------------------------------
  -- 8) JSON FINALE
  ---------------------------------------------------------------------------
  return jsonb_build_object(
    'fixture', to_jsonb(v_fixture),
    'home', j_home,
    'away', j_away,
    'standings', j_standings,
    'referee', j_referee,
    'h2h_direct', j_h2h_direct,
    'similar_matchups', j_similar_matchups
  );
end;
$function$;


CREATE OR REPLACE FUNCTION public.refresh_prediction_calibration_buckets()
RETURNS void
LANGUAGE plpgsql
AS $function$
begin
  -- Preserve the legacy no-argument contract while delegating to the current,
  -- run-scoped implementation. prediction_ai is the ai_v1 source surface.
  perform public.rebuild_prediction_calibration_buckets_for_model_v3(
    'ai_v1',
    80,
    0.10,
    365,
    150,
    true,
    250,
    5
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.settle_prediction_emissions_for_fixture(p_fixture_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
AS $function$
declare
  r record;
  v_status text;
  v_score_home numeric;
  v_score_away numeric;
  v_actual numeric;
  v_label text;
  v_result text;
  v_selection_key text;
  v_closed integer := 0;
  v_skipped integer := 0;
begin
  select status, score_home, score_away
  into v_status, v_score_home, v_score_away
  from public.fixtures
  where id = p_fixture_id;

  if not found then
    return jsonb_build_object(
      'fixture_id', p_fixture_id,
      'closed', 0,
      'skipped', 0,
      'message', 'fixture_not_found'
    );
  end if;

  if coalesce(v_status, '') not in ('FT', 'AET', 'FT_PEN', 'PEN') then
    return jsonb_build_object(
      'fixture_id', p_fixture_id,
      'closed', 0,
      'skipped', 0,
      'message', 'fixture_not_closed'
    );
  end if;

  for r in
    select e.*
    from public.prediction_emissions e
    where e.fixture_id = p_fixture_id
      and coalesce(e.settlement_status, 'open') = 'open'
    order by e.card_id
  loop
    v_actual := public.get_prediction_emission_actual_value(
      r.fixture_id,
      r.market_key,
      r.side,
      r.scope
    );

    v_label := null;
    if upper(r.market_key) = 'BTTS' and v_actual is not null then
      v_label := case when v_actual = 1 then 'yes' else 'no' end;
    elsif upper(r.market_key) in ('MATCH_RESULT', '1X2')
      or lower(coalesce(r.meta->>'market_family', '')) = '1x2' then
      v_label := case
        when v_score_home > v_score_away then 'home'
        when v_score_home < v_score_away then 'away'
        else 'draw'
      end;
    elsif v_actual is not null then
      v_label := v_actual::text;
    end if;

    v_result := public.evaluate_prediction_emission(
      r.market_key,
      r.side,
      r.direction,
      r.line,
      v_actual,
      v_score_home,
      v_score_away,
      coalesce(r.meta, '{}'::jsonb)
    );

    if v_result is null then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    if v_result = 'push' then
      v_result := 'void';
    end if;

    if v_result not in ('win', 'loss', 'void') then
      raise exception 'Unsupported settlement result: %', v_result;
    end if;

    v_selection_key := coalesce(
      r.selection_key,
      public.build_prediction_selection_key(
        r.market_key,
        r.side,
        r.direction,
        r.line,
        coalesce(r.meta, '{}'::jsonb)
      )
    );

    update public.prediction_emissions
    set
      selection_key = v_selection_key,
      settlement_status = v_result,
      settlement_result = v_result,
      actual_value = v_actual,
      actual_label = v_label,
      settled_at = now()
    where id = r.id
      and coalesce(settlement_status, 'open') = 'open';

    if not found then
      continue;
    end if;

    insert into public.prediction_settlements (
      fixture_id,
      emission_id,
      outcome,
      settled_value,
      profit_per_unit,
      market_key,
      selection_key,
      scope,
      side,
      line,
      odds_decimal,
      prob_raw,
      prob_cal,
      home_score,
      away_score,
      meta,
      settled_at,
      updated_at
    )
    values (
      r.fixture_id,
      r.id,
      v_result,
      v_actual,
      case
        when v_result = 'win' and r.odds_decimal is not null then r.odds_decimal - 1
        when v_result = 'loss' then -1
        else 0
      end,
      r.market_key,
      v_selection_key,
      r.scope,
      r.side,
      r.line,
      r.odds_decimal,
      r.prob_raw,
      r.prob_cal,
      v_score_home::integer,
      v_score_away::integer,
      coalesce(r.meta, '{}'::jsonb),
      now(),
      now()
    )
    on conflict (emission_id) do update
    set
      outcome = excluded.outcome,
      settled_value = excluded.settled_value,
      profit_per_unit = excluded.profit_per_unit,
      market_key = excluded.market_key,
      selection_key = excluded.selection_key,
      scope = excluded.scope,
      side = excluded.side,
      line = excluded.line,
      odds_decimal = excluded.odds_decimal,
      prob_raw = excluded.prob_raw,
      prob_cal = excluded.prob_cal,
      home_score = excluded.home_score,
      away_score = excluded.away_score,
      meta = excluded.meta,
      settled_at = excluded.settled_at,
      updated_at = excluded.updated_at;

    v_closed := v_closed + 1;
  end loop;

  return jsonb_build_object(
    'fixture_id', p_fixture_id,
    'closed', v_closed,
    'skipped', v_skipped,
    'message', 'ok'
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.sync_prediction_ai_settlement_from_emissions(p_fixture_id integer DEFAULT NULL::integer)
RETURNS integer
LANGUAGE plpgsql
AS $function$
declare
  v_rows integer := 0;
begin
  with candidates as (
    select
      e.id,
      e.prediction_key,
      case
        when lower(coalesce(e.settlement_result, '')) in ('win', 'loss', 'void')
          then lower(e.settlement_result)
        when lower(coalesce(e.settlement_status, '')) in ('win', 'loss', 'void')
          then lower(e.settlement_status)
        else null
      end as outcome,
      coalesce(e.settled_at, e.last_updated, now()) as settled_at
    from public.prediction_emissions e
    where e.prediction_key is not null
      and (p_fixture_id is null or e.fixture_id = p_fixture_id)
  ),
  latest_settlement as (
    select distinct on (prediction_key)
      prediction_key,
      outcome,
      settled_at
    from candidates
    where outcome is not null
    order by prediction_key, settled_at desc nulls last, id desc
  )
  update public.prediction_ai ai
  set
    is_winning = ls.outcome,
    settled_at = ls.settled_at,
    updated_at = now()
  from latest_settlement ls
  where ai.prediction_key = ls.prediction_key
    and (
      ai.is_winning is distinct from ls.outcome
      or ai.settled_at is distinct from ls.settled_at
    );

  get diagnostics v_rows = row_count;
  return v_rows;
end;
$function$;
