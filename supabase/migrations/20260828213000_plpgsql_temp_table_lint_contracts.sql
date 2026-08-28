-- Teach plpgsql_check 2.7.x the exact shapes of function-local temporary tables.
-- These table pragmas do not disable, filter, or weaken linting: they let the
-- static checker validate every subsequent statement that references each temp table.
-- At runtime each PERFORM evaluates a constant and leaves the existing algorithms,
-- transaction boundaries, locks, temporary-table isolation, and result contracts intact.

CREATE OR REPLACE FUNCTION "public"."enqueue_due_match_overviews"("p_now" timestamp with time zone, "p_limit" integer) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'private', 'pg_temp'
    AS $$
declare
  effective_limit integer := least(greatest(coalesce(p_limit, 1), 1), 10);
  queued integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('match_overview_generation_scheduler', 0));

  delete from private.match_overview_jobs job
  using public.fixtures fixture
  where fixture.id = job.fixture_id
    and (
      fixture.date < p_now + interval '30 minutes'
      or upper(coalesce(fixture.status, '')) in ('FT', 'AET', 'PEN', 'FTP')
      or upper(coalesce(fixture.status, '')) like 'FT%'
      or fixture.home_team_id is null
      or fixture.away_team_id is null
    )
    and not exists (
      select 1
      from private.match_overview_generation_claims claim
      where claim.fixture_id = job.fixture_id
        and claim.expires_at > clock_timestamp()
    )
    and job.visible_at <= clock_timestamp();

  drop table if exists pg_temp.match_overview_due_candidates;
  create temporary table match_overview_due_candidates on commit drop as
  with eligible as (
    select fixture.*
    from public.fixtures fixture
    where fixture.date >= p_now + interval '30 minutes'
      and fixture.home_team_id is not null
      and fixture.away_team_id is not null
      and upper(coalesce(fixture.status, '')) not in ('FT', 'AET', 'PEN', 'FTP')
      and upper(coalesce(fixture.status, '')) not like 'FT%'
  ), classified as (
    select
      fixture.id as fixture_id,
      fixture.date as kickoff_at,
      fixture.date <= p_now + interval '40 minutes' as is_final_window,
      case
        when not exists (
          select 1
          from public.match_overview_generations generation
          where generation.fixture_id = fixture.id
            and generation.status = 'published'
        ) and not exists (
          select 1
          from private.match_overview_job_completions completion
          where completion.fixture_id = fixture.id
            and completion.refresh_kind = 'initial'
            and completion.completed_at >= p_now - interval '24 hours'
        ) then 'initial'
        when fixture.date <= p_now + interval '40 minutes'
          and not exists (
            select 1
            from private.match_overview_job_completions completion
            where completion.fixture_id = fixture.id
              and completion.refresh_kind = 'final'
          )
          and not exists (
            select 1
            from public.match_overview_generations generation
            where generation.fixture_id = fixture.id
              and generation.refresh_kind = 'final'
              and generation.provider_request_id is not null
          ) then 'final'
        when fixture.date > p_now + interval '40 minutes'
          and exists (
          select 1
          from public.match_overview_generations generation
          where generation.fixture_id = fixture.id
            and generation.status = 'published'
        ) and not exists (
          select 1
          from private.match_overview_job_completions completion
          where completion.fixture_id = fixture.id
            and completion.refresh_kind = 'routine'
            and completion.completed_at >= p_now - interval '24 hours'
        ) and not exists (
          select 1
          from private.match_overview_request_reservations reservation
          join public.match_overview_generations generation
            on generation.id = reservation.generation_id
          where generation.fixture_id = fixture.id
            and reservation.reserved_at >= p_now - interval '24 hours'
        ) then 'routine'
        else null
      end as refresh_kind
    from eligible fixture
  )
  select fixture_id, kickoff_at, refresh_kind, is_final_window
  from classified
  where refresh_kind is not null
    and not exists (
      select 1
      from private.match_overview_generation_claims claim
      where claim.fixture_id = classified.fixture_id
        and claim.expires_at > clock_timestamp()
    )
    and not exists (
      select 1
      from private.match_overview_jobs active_job
      where active_job.fixture_id = classified.fixture_id
        and active_job.visible_at > clock_timestamp()
    )
  order by
    case when is_final_window then 0 else 1 end,
    kickoff_at,
    fixture_id
  limit greatest(
    effective_limit - (
      select count(*)::integer
      from private.match_overview_jobs job
      where job.visible_at > clock_timestamp()
        or exists (
          select 1
          from private.match_overview_generation_claims claim
          where claim.fixture_id = job.fixture_id
            and claim.expires_at > clock_timestamp()
        )
    ),
    0
  );

  perform 'PRAGMA:table: [pg_temp].match_overview_due_candidates(fixture_id integer, kickoff_at timestamp with time zone, refresh_kind text, is_final_window boolean)';

  insert into private.match_overview_jobs (
    fixture_id,
    refresh_kind,
    is_final_window,
    scheduled_at,
    kickoff_at,
    visible_at
  )
  select fixture_id, refresh_kind, is_final_window, p_now, kickoff_at, clock_timestamp()
  from pg_temp.match_overview_due_candidates
  on conflict (fixture_id) do update
  set refresh_kind = excluded.refresh_kind,
      is_final_window = excluded.is_final_window,
      scheduled_at = excluded.scheduled_at,
      kickoff_at = excluded.kickoff_at,
      read_count = case
        when private.match_overview_jobs.refresh_kind is distinct from excluded.refresh_kind
          or private.match_overview_jobs.is_final_window is distinct from excluded.is_final_window
        then 0
        else private.match_overview_jobs.read_count
      end,
      enqueued_at = case
        when private.match_overview_jobs.refresh_kind is distinct from excluded.refresh_kind
          or private.match_overview_jobs.is_final_window is distinct from excluded.is_final_window
        then clock_timestamp()
        else private.match_overview_jobs.enqueued_at
      end,
      visible_at = least(private.match_overview_jobs.visible_at, excluded.visible_at)
  where not exists (
    select 1
    from private.match_overview_generation_claims claim
    where claim.fixture_id = excluded.fixture_id
      and claim.expires_at > clock_timestamp()
  )
  and private.match_overview_jobs.visible_at <= clock_timestamp()
  and (
    private.match_overview_jobs.refresh_kind is distinct from excluded.refresh_kind
    or private.match_overview_jobs.is_final_window is distinct from excluded.is_final_window
    or private.match_overview_jobs.kickoff_at is distinct from excluded.kickoff_at
  );
  get diagnostics queued = row_count;

  -- Claimed rows are never evicted. All other rows are a top-N projection of current
  -- authoritative eligibility, so backlog stays bounded and new final-window work can pre-empt it.
  delete from private.match_overview_jobs job
  where job.visible_at <= clock_timestamp()
    and not exists (
      select 1
      from private.match_overview_generation_claims claim
      where claim.fixture_id = job.fixture_id
        and claim.expires_at > clock_timestamp()
    )
    and not exists (
      select 1
      from pg_temp.match_overview_due_candidates candidate
      where candidate.fixture_id = job.fixture_id
    );

  return queued;
end;
$$;


CREATE OR REPLACE FUNCTION "public"."fn_rebuild_calibration_run"("p_model" "text" DEFAULT 'ai_v1'::"text", "p_lookback_days" integer DEFAULT 365, "p_min_sample" integer DEFAULT 80, "p_bucket_width" numeric DEFAULT 0.1) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_run_id bigint;
  v_src int;
  v_specific int; v_fallback int; v_default int;
BEGIN
  SELECT count(*) INTO v_src
  FROM public.prediction_settlements s
  WHERE s.outcome IN ('win','loss') AND s.prob_raw IS NOT NULL
    AND s.settled_at >= now() - make_interval(days => p_lookback_days);

  INSERT INTO public.prediction_calibration_runs
    (raw_model_version, created_at, activated_at, source_rows, min_bucket_sample, bucket_width, lookback_days, status, notes)
  VALUES
    (p_model, now(), NULL, v_src, p_min_sample, p_bucket_width, p_lookback_days, 'staged',
     'auto-rebuild via fn_rebuild_calibration_run')
  RETURNING id INTO v_run_id;

  CREATE TEMP TABLE tmp_s ON COMMIT DROP AS
  SELECT market_key, selection_key, prob_raw,
         (outcome='win')::int AS win,
         least(floor(prob_raw / p_bucket_width)::int, (1.0/p_bucket_width)::int - 1) AS b
  FROM public.prediction_settlements
  WHERE outcome IN ('win','loss') AND prob_raw IS NOT NULL
    AND settled_at >= now() - make_interval(days => p_lookback_days);

  perform 'PRAGMA:table: tmp_s(market_key text, selection_key text, prob_raw numeric, win integer, b integer)';

  -- SPECIFIC: richiede selection_key NON nullo (altrimenti collide col fallback)
  INSERT INTO public.prediction_calibration_buckets
    (market_key, selection_key, prob_bucket_low, prob_bucket_high, sample_size, wins, losses,
     balance_ratio, avg_predicted_prob, actual_win_rate, calibration_factor, is_default,
     calibration_run_id, bucket_scope, updated_at)
  SELECT market_key, selection_key,
         b*p_bucket_width, least(b*p_bucket_width+p_bucket_width,1),
         count(*), sum(win), sum(1-win),
         CASE WHEN greatest(sum(win),sum(1-win))>0 THEN least(sum(win),sum(1-win))::numeric/greatest(sum(win),sum(1-win)) ELSE 0 END,
         avg(prob_raw), avg(win::numeric),
         CASE WHEN avg(prob_raw)>0 THEN avg(win::numeric)/avg(prob_raw) ELSE NULL END,
         false, v_run_id, 'specific', now()
  FROM tmp_s WHERE selection_key IS NOT NULL
  GROUP BY market_key, selection_key, b
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_specific = ROW_COUNT;

  INSERT INTO public.prediction_calibration_buckets
    (market_key, selection_key, prob_bucket_low, prob_bucket_high, sample_size, wins, losses,
     balance_ratio, avg_predicted_prob, actual_win_rate, calibration_factor, is_default,
     calibration_run_id, bucket_scope, updated_at)
  SELECT market_key, NULL,
         b*p_bucket_width, least(b*p_bucket_width+p_bucket_width,1),
         count(*), sum(win), sum(1-win),
         CASE WHEN greatest(sum(win),sum(1-win))>0 THEN least(sum(win),sum(1-win))::numeric/greatest(sum(win),sum(1-win)) ELSE 0 END,
         avg(prob_raw), avg(win::numeric),
         CASE WHEN avg(prob_raw)>0 THEN avg(win::numeric)/avg(prob_raw) ELSE NULL END,
         false, v_run_id, 'market_fallback', now()
  FROM tmp_s GROUP BY market_key, b
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_fallback = ROW_COUNT;

  INSERT INTO public.prediction_calibration_buckets
    (market_key, selection_key, prob_bucket_low, prob_bucket_high, sample_size, wins, losses,
     balance_ratio, avg_predicted_prob, actual_win_rate, calibration_factor, is_default,
     calibration_run_id, bucket_scope, updated_at)
  SELECT market_key, NULL, 0, 1,
         count(*), sum(win), sum(1-win),
         CASE WHEN greatest(sum(win),sum(1-win))>0 THEN least(sum(win),sum(1-win))::numeric/greatest(sum(win),sum(1-win)) ELSE 0 END,
         avg(prob_raw), avg(win::numeric),
         CASE WHEN avg(prob_raw)>0 THEN avg(win::numeric)/avg(prob_raw) ELSE NULL END,
         true, v_run_id, 'market_default', now()
  FROM tmp_s GROUP BY market_key
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_default = ROW_COUNT;

  RETURN jsonb_build_object(
    'run_id', v_run_id, 'status','staged', 'source_rows', v_src,
    'specific', v_specific, 'market_fallback', v_fallback, 'market_default', v_default);
END; $$;


CREATE OR REPLACE FUNCTION "public"."fn_rebuild_team_elo"("p_k" numeric DEFAULT 20, "p_hfa" numeric DEFAULT 60, "p_base" numeric DEFAULT 1500) RETURNS integer
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  r record; v_eh numeric; v_ea numeric; v_exp numeric; v_act numeric; v_count int := 0;
BEGIN
  CREATE TEMP TABLE _elo(team_id int, league_id int, season_id int, elo numeric, games int,
    PRIMARY KEY(team_id, league_id, season_id)) ON COMMIT DROP;

  perform 'PRAGMA:table: _elo(team_id integer, league_id integer, season_id integer, elo numeric, games integer)';

  FOR r IN
    SELECT f.league_id, f.season_id, f.home_team_id, f.away_team_id, f.score_home, f.score_away
    FROM public.fixtures f
    WHERE upper(coalesce(f.status,'')) IN ('FT','AET','PEN')
      AND f.score_home IS NOT NULL AND f.score_away IS NOT NULL
      AND f.home_team_id IS NOT NULL AND f.away_team_id IS NOT NULL
      AND f.league_id IS NOT NULL AND f.season_id IS NOT NULL
    ORDER BY f.season_id, f.date, f.id
  LOOP
    INSERT INTO _elo VALUES (r.home_team_id, r.league_id, r.season_id, p_base, 0) ON CONFLICT DO NOTHING;
    INSERT INTO _elo VALUES (r.away_team_id, r.league_id, r.season_id, p_base, 0) ON CONFLICT DO NOTHING;
    SELECT elo INTO v_eh FROM _elo WHERE team_id=r.home_team_id AND league_id=r.league_id AND season_id=r.season_id;
    SELECT elo INTO v_ea FROM _elo WHERE team_id=r.away_team_id AND league_id=r.league_id AND season_id=r.season_id;
    v_exp := 1.0/(1.0 + power(10, ((v_ea - (v_eh + p_hfa))/400.0)));
    v_act := CASE WHEN r.score_home > r.score_away THEN 1.0
                  WHEN r.score_home = r.score_away THEN 0.5 ELSE 0.0 END;
    UPDATE _elo SET elo = v_eh + p_k*(v_act - v_exp), games=games+1
      WHERE team_id=r.home_team_id AND league_id=r.league_id AND season_id=r.season_id;
    UPDATE _elo SET elo = v_ea + p_k*((1-v_act) - (1-v_exp)), games=games+1
      WHERE team_id=r.away_team_id AND league_id=r.league_id AND season_id=r.season_id;
  END LOOP;

  DELETE FROM public.team_elo;
  INSERT INTO public.team_elo(team_id, league_id, season_id, elo, games, updated_at)
  SELECT team_id, league_id, season_id, round(elo,1), games, now() FROM _elo;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END; $$;


CREATE OR REPLACE FUNCTION "public"."rebuild_prediction_calibration_buckets_for_model"("p_raw_model_version" "text", "p_min_bucket_sample" integer, "p_bucket_width" numeric, "p_lookback_days" integer) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
declare
  v_run_id bigint;
  v_source_rows integer := 0;
  v_specific_rows integer := 0;
  v_selection_default_rows integer := 0;
  v_market_default_rows integer := 0;
  v_total_bucket_rows integer := 0;
begin
  if coalesce(trim(p_raw_model_version), '') = '' then
    raise exception 'p_raw_model_version is required';
  end if;

  if p_min_bucket_sample < 1 then
    raise exception 'p_min_bucket_sample must be >= 1';
  end if;

  if p_bucket_width <= 0 or p_bucket_width >= 1 then
    raise exception 'p_bucket_width must be > 0 and < 1';
  end if;

  insert into public.prediction_calibration_runs (
    raw_model_version,
    min_bucket_sample,
    bucket_width,
    lookback_days,
    status
  )
  values (
    p_raw_model_version,
    p_min_bucket_sample,
    p_bucket_width,
    p_lookback_days,
    'building'
  )
  returning id into v_run_id;

  drop table if exists tmp_prediction_calibration_source;
  drop table if exists tmp_prediction_calibration_specific;
  drop table if exists tmp_prediction_calibration_selection_defaults;
  drop table if exists tmp_prediction_calibration_market_defaults;

  create temporary table tmp_prediction_calibration_source (
    id bigint not null,
    market_key text not null,
    selection_key text,
    settled_at timestamptz not null,
    pred_prob numeric not null,
    outcome numeric not null
  ) on commit drop;

  perform 'PRAGMA:table: tmp_prediction_calibration_source(id bigint, market_key text, selection_key text, settled_at timestamp with time zone, pred_prob numeric, outcome numeric)';

  insert into tmp_prediction_calibration_source (
    id,
    market_key,
    selection_key,
    settled_at,
    pred_prob,
    outcome
  )
  select
    pe.id,
    pe.market_key,
    nullif(trim(pe.selection_key), '') as selection_key,
    pe.settled_at,
    greatest(0::numeric, least(1::numeric, pe.prob_raw)) as pred_prob,
    case
      when pe.settlement_status = 'win' then 1::numeric
      else 0::numeric
    end as outcome
  from public.prediction_emissions pe
  where pe.raw_model_version = p_raw_model_version
    and pe.market_key in (
      'BTTS',
      'GOALS_OVER_UNDER',
      'GOALS_OU_1H',
      'HOME_TEAM_GOALS',
      'AWAY_TEAM_GOALS'
    )
    and pe.settlement_status in ('win', 'loss')
    and pe.settled_at is not null
    and pe.prob_raw is not null
    and (
      p_lookback_days is null
      or pe.settled_at >= now() - make_interval(days => p_lookback_days)
    );

  get diagnostics v_source_rows = row_count;

  if v_source_rows = 0 then
    update public.prediction_calibration_runs
    set
      status = 'failed',
      notes = 'No eligible settled emissions found for rebuild'
    where id = v_run_id;

    return jsonb_build_object(
      'run_id', v_run_id,
      'raw_model_version', p_raw_model_version,
      'status', 'no_source_rows',
      'source_rows_used', 0,
      'specific_buckets_inserted', 0,
      'selection_defaults_inserted', 0,
      'market_defaults_inserted', 0
    );
  end if;

  create temporary table tmp_prediction_calibration_specific
  on commit drop
  as
  with bucketed as (
    select
      market_key,
      selection_key,
      (floor(least(pred_prob, 0.999999)::numeric / p_bucket_width) * p_bucket_width)::numeric(10,4) as prob_bucket_low,
      least(
        1::numeric,
        (floor(least(pred_prob, 0.999999)::numeric / p_bucket_width) * p_bucket_width) + p_bucket_width
      )::numeric(10,4) as prob_bucket_high,
      pred_prob,
      outcome
    from tmp_prediction_calibration_source
    where selection_key is not null
  ),
  grouped as (
    select
      market_key,
      selection_key,
      prob_bucket_low,
      prob_bucket_high,
      count(*)::integer as sample_size,
      avg(pred_prob)::numeric(12,6) as avg_predicted_prob,
      avg(outcome)::numeric(12,6) as actual_win_rate
    from bucketed
    group by
      market_key,
      selection_key,
      prob_bucket_low,
      prob_bucket_high
    having count(*) >= p_min_bucket_sample
  )
  select
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    case
      when avg_predicted_prob > 0
        then (actual_win_rate / avg_predicted_prob)::numeric(12,6)
      else 1::numeric
    end as calibration_factor
  from grouped;

  perform 'PRAGMA:table: tmp_prediction_calibration_specific(market_key text, selection_key text, prob_bucket_low numeric(10,4), prob_bucket_high numeric(10,4), sample_size integer, avg_predicted_prob numeric(12,6), actual_win_rate numeric(12,6), calibration_factor numeric(12,6))';

  create temporary table tmp_prediction_calibration_selection_defaults
  on commit drop
  as
  select
    market_key,
    selection_key,
    0::numeric(10,4) as prob_bucket_low,
    1::numeric(10,4) as prob_bucket_high,
    count(*)::integer as sample_size,
    avg(pred_prob)::numeric(12,6) as avg_predicted_prob,
    avg(outcome)::numeric(12,6) as actual_win_rate,
    case
      when avg(pred_prob) > 0
        then (avg(outcome) / avg(pred_prob))::numeric(12,6)
      else 1::numeric
    end as calibration_factor
  from tmp_prediction_calibration_source
  where selection_key is not null
  group by market_key, selection_key
  having count(*) >= p_min_bucket_sample;

  perform 'PRAGMA:table: tmp_prediction_calibration_selection_defaults(market_key text, selection_key text, prob_bucket_low numeric(10,4), prob_bucket_high numeric(10,4), sample_size integer, avg_predicted_prob numeric(12,6), actual_win_rate numeric(12,6), calibration_factor numeric(12,6))';

  create temporary table tmp_prediction_calibration_market_defaults
  on commit drop
  as
  select
    market_key,
    null::text as selection_key,
    0::numeric(10,4) as prob_bucket_low,
    1::numeric(10,4) as prob_bucket_high,
    count(*)::integer as sample_size,
    avg(pred_prob)::numeric(12,6) as avg_predicted_prob,
    avg(outcome)::numeric(12,6) as actual_win_rate,
    case
      when avg(pred_prob) > 0
        then (avg(outcome) / avg(pred_prob))::numeric(12,6)
      else 1::numeric
    end as calibration_factor
  from tmp_prediction_calibration_source
  group by market_key
  having count(*) >= p_min_bucket_sample;

  perform 'PRAGMA:table: tmp_prediction_calibration_market_defaults(market_key text, selection_key text, prob_bucket_low numeric(10,4), prob_bucket_high numeric(10,4), sample_size integer, avg_predicted_prob numeric(12,6), actual_win_rate numeric(12,6), calibration_factor numeric(12,6))';

  select count(*) into v_specific_rows
  from tmp_prediction_calibration_specific;

  select count(*) into v_selection_default_rows
  from tmp_prediction_calibration_selection_defaults;

  select count(*) into v_market_default_rows
  from tmp_prediction_calibration_market_defaults;

  v_total_bucket_rows :=
      coalesce(v_specific_rows, 0)
    + coalesce(v_selection_default_rows, 0)
    + coalesce(v_market_default_rows, 0);

  if v_total_bucket_rows = 0 then
    update public.prediction_calibration_runs
    set
      status = 'failed',
      source_rows = v_source_rows,
      notes = 'Source rows found, but no buckets met the minimum sample threshold'
    where id = v_run_id;

    return jsonb_build_object(
      'run_id', v_run_id,
      'raw_model_version', p_raw_model_version,
      'status', 'no_buckets_inserted',
      'source_rows_used', v_source_rows,
      'specific_buckets_inserted', 0,
      'selection_defaults_inserted', 0,
      'market_defaults_inserted', 0
    );
  end if;

  delete from public.prediction_calibration_buckets b
  where exists (
    select 1
    from (
      select distinct market_key, selection_key
      from tmp_prediction_calibration_specific

      union

      select distinct market_key, selection_key
      from tmp_prediction_calibration_selection_defaults

      union

      select distinct market_key, selection_key
      from tmp_prediction_calibration_market_defaults
    ) d
    where d.market_key = b.market_key
      and coalesce(d.selection_key, '__NULL__') = coalesce(b.selection_key, '__NULL__')
  );

  insert into public.prediction_calibration_buckets (
    calibration_run_id,
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default
  )
  select
    v_run_id,
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    now(),
    false
  from tmp_prediction_calibration_specific;

  insert into public.prediction_calibration_buckets (
    calibration_run_id,
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default
  )
  select
    v_run_id,
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    now(),
    true
  from tmp_prediction_calibration_selection_defaults;

  insert into public.prediction_calibration_buckets (
    calibration_run_id,
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default
  )
  select
    v_run_id,
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    now(),
    true
  from tmp_prediction_calibration_market_defaults;

  update public.prediction_calibration_runs
  set status = 'archived'
  where raw_model_version = p_raw_model_version
    and status = 'active'
    and id <> v_run_id;

  update public.prediction_calibration_runs
  set
    source_rows = v_source_rows,
    activated_at = now(),
    status = 'active'
  where id = v_run_id;

  return jsonb_build_object(
    'run_id', v_run_id,
    'raw_model_version', p_raw_model_version,
    'status', 'active',
    'source_rows_used', v_source_rows,
    'specific_buckets_inserted', v_specific_rows,
    'selection_defaults_inserted', v_selection_default_rows,
    'market_defaults_inserted', v_market_default_rows
  );

exception
  when others then
    if v_run_id is not null then
      update public.prediction_calibration_runs
      set
        status = 'failed',
        notes = left(sqlerrm, 500)
      where id = v_run_id;
    end if;
    raise;
end;
$$;


CREATE OR REPLACE FUNCTION "public"."rebuild_prediction_calibration_buckets_for_model_v2"("p_raw_model_version" "text", "p_min_bucket_sample_specific" integer DEFAULT 80, "p_bucket_width" numeric DEFAULT 0.10, "p_lookback_days" integer DEFAULT 365, "p_min_bucket_sample_fallback" integer DEFAULT 150, "p_build_market_default" boolean DEFAULT true, "p_min_bucket_sample_default" integer DEFAULT 250) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
declare
  v_run_id bigint;
  v_source_rows integer := 0;
  v_specific_rows integer := 0;
  v_fallback_rows integer := 0;
  v_default_rows integer := 0;
begin
  if p_bucket_width is null or p_bucket_width <= 0 or p_bucket_width > 1 then
    raise exception 'p_bucket_width must be > 0 and <= 1';
  end if;

  insert into public.prediction_calibration_runs (
    raw_model_version,
    min_bucket_sample,
    bucket_width,
    lookback_days,
    status,
    notes
  )
  values (
    p_raw_model_version,
    p_min_bucket_sample_specific,
    p_bucket_width,
    p_lookback_days,
    'building',
    format(
      'v2 rebuild | specific=%s | fallback=%s | default=%s',
      p_min_bucket_sample_specific,
      p_min_bucket_sample_fallback,
      p_min_bucket_sample_default
    )
  )
  returning id into v_run_id;

  create temp table tmp_calibration_source on commit drop as
  select
    e.market_key,
    e.selection_key,
    e.raw_model_version,
    coalesce(e.prob_raw, s.prob_raw) as prob_raw,
    case
      when s.outcome = 'win' then 1::numeric
      when s.outcome = 'loss' then 0::numeric
      else null::numeric
    end as outcome_binary
  from public.prediction_settlements s
  join public.prediction_emissions e
    on e.id = s.emission_id
  where e.raw_model_version = p_raw_model_version
    and s.outcome in ('win', 'loss')
    and coalesce(e.prob_raw, s.prob_raw) is not null
    and coalesce(e.settled_at, s.settled_at, now()) >= now() - make_interval(days => p_lookback_days)
    and e.market_key in (
      'BTTS',
      'GOALS_OVER_UNDER',
      'GOALS_OU_1H',
      'HOME_TEAM_GOALS',
      'AWAY_TEAM_GOALS'
    );

  perform 'PRAGMA:table: tmp_calibration_source(market_key text, selection_key text, raw_model_version text, prob_raw numeric, outcome_binary numeric)';

  select count(*) into v_source_rows
  from tmp_calibration_source;

  if v_source_rows = 0 then
    update public.prediction_calibration_runs
    set
      status = 'failed',
      notes = 'v2 rebuild failed: no source rows'
    where id = v_run_id;

    return jsonb_build_object(
      'ok', false,
      'reason', 'no_source_rows',
      'run_id', v_run_id
    );
  end if;

  with specific_buckets as (
    select
      market_key,
      selection_key,
      round((floor(prob_raw / p_bucket_width) * p_bucket_width)::numeric, 6) as prob_bucket_low,
      least(
        1::numeric,
        round(((floor(prob_raw / p_bucket_width) * p_bucket_width) + p_bucket_width)::numeric, 6)
      ) as prob_bucket_high,
      count(*)::integer as sample_size,
      avg(prob_raw)::numeric as avg_predicted_prob,
      avg(outcome_binary)::numeric as actual_win_rate,
      sum(case when outcome_binary = 1 then 1 else 0 end)::integer as wins,
      sum(case when outcome_binary = 0 then 1 else 0 end)::integer as losses
    from tmp_calibration_source
    group by
      market_key,
      selection_key,
      round((floor(prob_raw / p_bucket_width) * p_bucket_width)::numeric, 6),
      least(
        1::numeric,
        round(((floor(prob_raw / p_bucket_width) * p_bucket_width) + p_bucket_width)::numeric, 6)
      )
  )
  insert into public.prediction_calibration_buckets (
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default,
    calibration_run_id,
    bucket_scope,
    wins,
    losses,
    balance_ratio
  )
  select
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    case
      when avg_predicted_prob > 0 then actual_win_rate / avg_predicted_prob
      else null
    end as calibration_factor,
    now(),
    false,
    v_run_id,
    'specific',
    wins,
    losses,
    case
      when greatest(wins, losses) > 0
      then round((least(wins, losses)::numeric / greatest(wins, losses)), 6)
      else 0
    end as balance_ratio
  from specific_buckets
  where sample_size >= p_min_bucket_sample_specific;

  get diagnostics v_specific_rows = row_count;

  with fallback_buckets as (
    select
      market_key,
      round((floor(prob_raw / p_bucket_width) * p_bucket_width)::numeric, 6) as prob_bucket_low,
      least(
        1::numeric,
        round(((floor(prob_raw / p_bucket_width) * p_bucket_width) + p_bucket_width)::numeric, 6)
      ) as prob_bucket_high,
      count(*)::integer as sample_size,
      avg(prob_raw)::numeric as avg_predicted_prob,
      avg(outcome_binary)::numeric as actual_win_rate,
      sum(case when outcome_binary = 1 then 1 else 0 end)::integer as wins,
      sum(case when outcome_binary = 0 then 1 else 0 end)::integer as losses
    from tmp_calibration_source
    group by
      market_key,
      round((floor(prob_raw / p_bucket_width) * p_bucket_width)::numeric, 6),
      least(
        1::numeric,
        round(((floor(prob_raw / p_bucket_width) * p_bucket_width) + p_bucket_width)::numeric, 6)
      )
  )
  insert into public.prediction_calibration_buckets (
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default,
    calibration_run_id,
    bucket_scope,
    wins,
    losses,
    balance_ratio
  )
  select
    market_key,
    null::text as selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    case
      when avg_predicted_prob > 0 then actual_win_rate / avg_predicted_prob
      else null
    end as calibration_factor,
    now(),
    false,
    v_run_id,
    'market_fallback',
    wins,
    losses,
    case
      when greatest(wins, losses) > 0
      then round((least(wins, losses)::numeric / greatest(wins, losses)), 6)
      else 0
    end as balance_ratio
  from fallback_buckets
  where sample_size >= p_min_bucket_sample_fallback;

  get diagnostics v_fallback_rows = row_count;

  if p_build_market_default then
    with default_buckets as (
      select
        market_key,
        count(*)::integer as sample_size,
        avg(prob_raw)::numeric as avg_predicted_prob,
        avg(outcome_binary)::numeric as actual_win_rate,
        sum(case when outcome_binary = 1 then 1 else 0 end)::integer as wins,
        sum(case when outcome_binary = 0 then 1 else 0 end)::integer as losses
      from tmp_calibration_source
      group by market_key
    )
    insert into public.prediction_calibration_buckets (
      market_key,
      selection_key,
      prob_bucket_low,
      prob_bucket_high,
      sample_size,
      avg_predicted_prob,
      actual_win_rate,
      calibration_factor,
      updated_at,
      is_default,
      calibration_run_id,
      bucket_scope,
      wins,
      losses,
      balance_ratio
    )
    select
      market_key,
      null::text as selection_key,
      0::numeric as prob_bucket_low,
      1::numeric as prob_bucket_high,
      sample_size,
      avg_predicted_prob,
      actual_win_rate,
      case
        when avg_predicted_prob > 0 then actual_win_rate / avg_predicted_prob
        else null
      end as calibration_factor,
      now(),
      true,
      v_run_id,
      'market_default',
      wins,
      losses,
      case
        when greatest(wins, losses) > 0
        then round((least(wins, losses)::numeric / greatest(wins, losses)), 6)
        else 0
      end as balance_ratio
    from default_buckets
    where sample_size >= p_min_bucket_sample_default;

    get diagnostics v_default_rows = row_count;
  end if;

  update public.prediction_calibration_runs
  set status = 'archived'
  where raw_model_version = p_raw_model_version
    and status = 'active'
    and id <> v_run_id;

  update public.prediction_calibration_runs
  set
    status = 'active',
    activated_at = now(),
    source_rows = v_source_rows,
    notes = format(
      'v2 active | source_rows=%s | specific=%s | fallback=%s | default=%s',
      v_source_rows,
      v_specific_rows,
      v_fallback_rows,
      v_default_rows
    )
  where id = v_run_id;

  return jsonb_build_object(
    'ok', true,
    'run_id', v_run_id,
    'source_rows', v_source_rows,
    'specific_rows', v_specific_rows,
    'fallback_rows', v_fallback_rows,
    'default_rows', v_default_rows
  );

exception
  when others then
    if v_run_id is not null then
      update public.prediction_calibration_runs
      set
        status = 'failed',
        notes = coalesce(sqlerrm, 'unknown error')
      where id = v_run_id;
    end if;
    raise;
end;
$$;


CREATE OR REPLACE FUNCTION "public"."rebuild_prediction_calibration_buckets_for_model_v3"("p_raw_model_version" "text" DEFAULT 'ai_v1'::"text", "p_min_bucket_sample" integer DEFAULT 80, "p_bucket_width" numeric DEFAULT 0.10, "p_lookback_days" integer DEFAULT 365, "p_default_min_sample" integer DEFAULT 150, "p_archive_previous" boolean DEFAULT true, "p_reliability_full_sample" integer DEFAULT 250, "p_min_wins_losses" integer DEFAULT 5) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
declare
  v_run_id bigint;
  v_previous_active_run_ids bigint[];
  v_source_rows integer := 0;
  v_markets_count integer := 0;
  v_specific_buckets integer := 0;
  v_market_fallback_buckets integer := 0;
  v_market_default_buckets integer := 0;
  v_total_buckets integer := 0;
begin
  if p_raw_model_version is null or length(trim(p_raw_model_version)) = 0 then
    raise exception 'p_raw_model_version cannot be null/empty';
  end if;

  if p_min_bucket_sample < 1 then
    raise exception 'p_min_bucket_sample must be >= 1. Received: %', p_min_bucket_sample;
  end if;

  if p_default_min_sample < 1 then
    raise exception 'p_default_min_sample must be >= 1. Received: %', p_default_min_sample;
  end if;

  if p_min_wins_losses < 0 then
    raise exception 'p_min_wins_losses must be >= 0. Received: %', p_min_wins_losses;
  end if;

  if p_bucket_width <= 0 or p_bucket_width > 1 then
    raise exception 'p_bucket_width must be > 0 and <= 1. Received: %', p_bucket_width;
  end if;

  select coalesce(
    array_agg(id order by coalesce(activated_at, created_at) desc, id desc),
    '{}'::bigint[]
  )
  into v_previous_active_run_ids
  from public.prediction_calibration_runs
  where raw_model_version = p_raw_model_version
    and status = 'active';

  insert into public.prediction_calibration_runs (
    raw_model_version,
    created_at,
    source_rows,
    min_bucket_sample,
    bucket_width,
    lookback_days,
    status,
    notes
  )
  values (
    p_raw_model_version,
    now(),
    0,
    p_min_bucket_sample,
    p_bucket_width,
    p_lookback_days,
    'building',
    concat(
      'v3 safe compatible with get_prediction_calibration_bucket_v2. ',
      'Scopes generated: specific, market_fallback, market_default. ',
      'No hardcoded market whitelist. ',
      'min_bucket_sample=', p_min_bucket_sample,
      ', bucket_width=', p_bucket_width,
      ', default_min_sample=', p_default_min_sample,
      ', reliability_full_sample=', p_reliability_full_sample,
      ', min_wins_losses=', p_min_wins_losses
    )
  )
  returning id into v_run_id;

  drop table if exists pg_temp.tmp_calibration_source;
  drop table if exists pg_temp.tmp_calibration_source_bucketed;

  create temporary table tmp_calibration_source on commit drop as
  select
    e.id as emission_id,
    e.market_key,
    nullif(coalesce(e.selection_key, e.direction), '') as selection_key,
    greatest(0.0001::numeric, least(0.9999::numeric, e.prob_raw::numeric)) as prob_raw,
    case
      when coalesce(ps.outcome, e.settlement_result) = 'win' then 1
      when coalesce(ps.outcome, e.settlement_result) = 'loss' then 0
      else null
    end as y_win,
    coalesce(e.emitted_at_first, e.emitted_at, e.last_updated) as basis_at
  from public.prediction_emissions e
  left join lateral (
    select ps1.outcome
    from public.prediction_settlements ps1
    where ps1.emission_id = e.id
    order by
      ps1.updated_at desc nulls last,
      ps1.settled_at desc nulls last,
      ps1.id desc
    limit 1
  ) ps on true
  where e.raw_model_version = p_raw_model_version
    and e.market_key is not null
    and e.prob_raw is not null
    and e.prob_raw > 0
    and e.prob_raw < 1
    and coalesce(ps.outcome, e.settlement_result) in ('win', 'loss')
    and (
      p_lookback_days is null
      or coalesce(e.emitted_at_first, e.emitted_at, e.last_updated) >= now() - make_interval(days => p_lookback_days)
    );

  perform 'PRAGMA:table: tmp_calibration_source(emission_id bigint, market_key text, selection_key text, prob_raw numeric, y_win integer, basis_at timestamp with time zone)';

  select count(*) into v_source_rows
  from tmp_calibration_source;

  select count(distinct market_key) into v_markets_count
  from tmp_calibration_source;

  if v_source_rows = 0 then
    update public.prediction_calibration_runs
    set
      source_rows = 0,
      status = 'failed',
      notes = coalesce(notes, '') || ' | failed: no usable settled win/loss rows'
    where id = v_run_id;

    return jsonb_build_object(
      'ok', false,
      'reason', 'NO_USABLE_SETTLED_ROWS',
      'calibration_run_id', v_run_id,
      'previous_active_run_ids', v_previous_active_run_ids,
      'raw_model_version', p_raw_model_version,
      'source_rows', 0
    );
  end if;

  create temporary table tmp_calibration_source_bucketed on commit drop as
  select
    market_key,
    selection_key,
    prob_raw,
    y_win,
    greatest(
      0::numeric,
      least(
        1::numeric - p_bucket_width,
        floor(prob_raw / p_bucket_width) * p_bucket_width
      )
    )::numeric as prob_bucket_low
  from tmp_calibration_source;

  perform 'PRAGMA:table: tmp_calibration_source_bucketed(market_key text, selection_key text, prob_raw numeric, y_win integer, prob_bucket_low numeric)';

  /*
    1) SPECIFIC buckets.
    Used by get_prediction_calibration_bucket_v2 precedence_rank = 1.
    market_key + selection_key + probability bucket.
  */
  insert into public.prediction_calibration_buckets (
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default,
    calibration_run_id,
    bucket_scope,
    wins,
    losses,
    balance_ratio
  )
  select
    market_key,
    selection_key,
    prob_bucket_low,
    least(1::numeric, prob_bucket_low + p_bucket_width) as prob_bucket_high,
    count(*)::integer as sample_size,
    avg(prob_raw)::numeric as avg_predicted_prob,
    avg(y_win)::numeric as actual_win_rate,
    case
      when avg(prob_raw) > 0 then avg(y_win)::numeric / avg(prob_raw)::numeric
      else null
    end as calibration_factor,
    now() as updated_at,
    false as is_default,
    v_run_id as calibration_run_id,
    'specific' as bucket_scope,
    sum(case when y_win = 1 then 1 else 0 end)::integer as wins,
    sum(case when y_win = 0 then 1 else 0 end)::integer as losses,
    case
      when greatest(
        sum(case when y_win = 1 then 1 else 0 end),
        sum(case when y_win = 0 then 1 else 0 end)
      ) > 0
      then
        least(
          sum(case when y_win = 1 then 1 else 0 end),
          sum(case when y_win = 0 then 1 else 0 end)
        )::numeric
        /
        greatest(
          sum(case when y_win = 1 then 1 else 0 end),
          sum(case when y_win = 0 then 1 else 0 end)
        )::numeric
      else null
    end as balance_ratio
  from tmp_calibration_source_bucketed
  where selection_key is not null
  group by
    market_key,
    selection_key,
    prob_bucket_low
  having count(*) >= p_min_bucket_sample
     and sum(case when y_win = 1 then 1 else 0 end) >= p_min_wins_losses
     and sum(case when y_win = 0 then 1 else 0 end) >= p_min_wins_losses;

  get diagnostics v_specific_buckets = row_count;

  /*
    2) MARKET_FALLBACK buckets.
    Used by get_prediction_calibration_bucket_v2 precedence_rank = 2.
    market_key + probability bucket, selection_key null.
    This is the important safety net for new markets/selections with sparse exact buckets.
  */
  insert into public.prediction_calibration_buckets (
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default,
    calibration_run_id,
    bucket_scope,
    wins,
    losses,
    balance_ratio
  )
  select
    market_key,
    null::text as selection_key,
    prob_bucket_low,
    least(1::numeric, prob_bucket_low + p_bucket_width) as prob_bucket_high,
    count(*)::integer as sample_size,
    avg(prob_raw)::numeric as avg_predicted_prob,
    avg(y_win)::numeric as actual_win_rate,
    case
      when avg(prob_raw) > 0 then avg(y_win)::numeric / avg(prob_raw)::numeric
      else null
    end as calibration_factor,
    now() as updated_at,
    false as is_default,
    v_run_id as calibration_run_id,
    'market_fallback' as bucket_scope,
    sum(case when y_win = 1 then 1 else 0 end)::integer as wins,
    sum(case when y_win = 0 then 1 else 0 end)::integer as losses,
    case
      when greatest(
        sum(case when y_win = 1 then 1 else 0 end),
        sum(case when y_win = 0 then 1 else 0 end)
      ) > 0
      then
        least(
          sum(case when y_win = 1 then 1 else 0 end),
          sum(case when y_win = 0 then 1 else 0 end)
        )::numeric
        /
        greatest(
          sum(case when y_win = 1 then 1 else 0 end),
          sum(case when y_win = 0 then 1 else 0 end)
        )::numeric
      else null
    end as balance_ratio
  from tmp_calibration_source_bucketed
  group by
    market_key,
    prob_bucket_low
  having count(*) >= p_min_bucket_sample
     and sum(case when y_win = 1 then 1 else 0 end) >= p_min_wins_losses
     and sum(case when y_win = 0 then 1 else 0 end) >= p_min_wins_losses;

  get diagnostics v_market_fallback_buckets = row_count;

  /*
    3) MARKET_DEFAULT buckets.
    Used by get_prediction_calibration_bucket_v2 precedence_rank = 3
    only when p_allow_market_default = true.
    market_key global default, selection_key null, range 0-1.
  */
  insert into public.prediction_calibration_buckets (
    market_key,
    selection_key,
    prob_bucket_low,
    prob_bucket_high,
    sample_size,
    avg_predicted_prob,
    actual_win_rate,
    calibration_factor,
    updated_at,
    is_default,
    calibration_run_id,
    bucket_scope,
    wins,
    losses,
    balance_ratio
  )
  select
    market_key,
    null::text as selection_key,
    0::numeric as prob_bucket_low,
    1::numeric as prob_bucket_high,
    count(*)::integer as sample_size,
    avg(prob_raw)::numeric as avg_predicted_prob,
    avg(y_win)::numeric as actual_win_rate,
    case
      when avg(prob_raw) > 0 then avg(y_win)::numeric / avg(prob_raw)::numeric
      else null
    end as calibration_factor,
    now() as updated_at,
    true as is_default,
    v_run_id as calibration_run_id,
    'market_default' as bucket_scope,
    sum(case when y_win = 1 then 1 else 0 end)::integer as wins,
    sum(case when y_win = 0 then 1 else 0 end)::integer as losses,
    case
      when greatest(
        sum(case when y_win = 1 then 1 else 0 end),
        sum(case when y_win = 0 then 1 else 0 end)
      ) > 0
      then
        least(
          sum(case when y_win = 1 then 1 else 0 end),
          sum(case when y_win = 0 then 1 else 0 end)
        )::numeric
        /
        greatest(
          sum(case when y_win = 1 then 1 else 0 end),
          sum(case when y_win = 0 then 1 else 0 end)
        )::numeric
      else null
    end as balance_ratio
  from tmp_calibration_source
  group by
    market_key
  having count(*) >= p_default_min_sample
     and sum(case when y_win = 1 then 1 else 0 end) >= p_min_wins_losses
     and sum(case when y_win = 0 then 1 else 0 end) >= p_min_wins_losses;

  get diagnostics v_market_default_buckets = row_count;

  v_total_buckets := v_specific_buckets + v_market_fallback_buckets + v_market_default_buckets;

  if v_total_buckets = 0 then
    update public.prediction_calibration_runs
    set
      source_rows = v_source_rows,
      status = 'failed',
      notes = coalesce(notes, '') || concat(
        ' | failed: source rows exist but no buckets passed guardrails. source_rows=',
        v_source_rows,
        ', markets=',
        v_markets_count
      )
    where id = v_run_id;

    return jsonb_build_object(
      'ok', false,
      'reason', 'NO_BUCKETS_PASSED_GUARDRAILS',
      'calibration_run_id', v_run_id,
      'previous_active_run_ids', v_previous_active_run_ids,
      'raw_model_version', p_raw_model_version,
      'source_rows', v_source_rows,
      'markets_count', v_markets_count,
      'specific_buckets_inserted', v_specific_buckets,
      'market_fallback_buckets_inserted', v_market_fallback_buckets,
      'market_default_buckets_inserted', v_market_default_buckets
    );
  end if;

  if p_archive_previous is true then
    update public.prediction_calibration_runs
    set status = 'archived'
    where id = any(v_previous_active_run_ids)
      and id <> v_run_id;
  end if;

  update public.prediction_calibration_runs
  set
    source_rows = v_source_rows,
    status = 'active',
    activated_at = now(),
    notes = coalesce(notes, '') || concat(
      ' | completed: source_rows=',
      v_source_rows,
      ', markets=',
      v_markets_count,
      ', specific_buckets=',
      v_specific_buckets,
      ', market_fallback_buckets=',
      v_market_fallback_buckets,
      ', market_default_buckets=',
      v_market_default_buckets,
      ', previous_active_run_ids=',
      coalesce(v_previous_active_run_ids::text, '{}')
    )
  where id = v_run_id;

  return jsonb_build_object(
    'ok', true,
    'calibration_run_id', v_run_id,
    'previous_active_run_ids', v_previous_active_run_ids,
    'raw_model_version', p_raw_model_version,
    'source_rows', v_source_rows,
    'markets_count', v_markets_count,
    'specific_buckets_inserted', v_specific_buckets,
    'market_fallback_buckets_inserted', v_market_fallback_buckets,
    'market_default_buckets_inserted', v_market_default_buckets,
    'total_buckets_inserted', v_total_buckets,
    'min_bucket_sample', p_min_bucket_sample,
    'bucket_width', p_bucket_width,
    'lookback_days', p_lookback_days,
    'default_min_sample', p_default_min_sample,
    'min_wins_losses', p_min_wins_losses,
    'getter_compatible_scopes', jsonb_build_array('specific', 'market_fallback', 'market_default')
  );
exception
  when others then
    if v_run_id is not null then
      update public.prediction_calibration_runs
      set
        status = 'failed',
        notes = coalesce(notes, '') || concat(' | exception: ', sqlerrm)
      where id = v_run_id;
    end if;

    raise;
end;
$$;


CREATE OR REPLACE FUNCTION "public"."upsert_prediction_emissions_stats_v24"("p_payload" "jsonb") RETURNS TABLE("input_rows" integer, "deduped_rows" integer, "duplicate_rows_removed" integer, "updated_rows" integer, "inserted_rows" integer, "stale_conflict_rows_deleted" integer)
    LANGUAGE "plpgsql"
    AS $$
declare
  v_input_rows integer := 0;
  v_deduped_rows integer := 0;
  v_deleted_rows integer := 0;
  v_updated_rows integer := 0;
  v_inserted_rows integer := 0;
begin
  drop table if exists pg_temp._ai_stats_v24_emissions_norm;

  create temp table _ai_stats_v24_emissions_norm on commit drop as
  with incoming as (
    select *
    from jsonb_to_recordset(coalesce(p_payload, '[]'::jsonb)) as x(
      fixture_id integer,
      card_id text,
      prediction_key text,
      scope text,
      market_key text,
      entity_id bigint,
      team_id bigint,
      side text,
      direction text,
      line numeric,
      expected numeric,
      prob numeric,
      confidence numeric,
      odds_decimal numeric,
      prob_raw numeric,
      prob_cal numeric,
      market_id integer,
      league_id integer,
      market_family text,
      selection_label text,
      line_key text,
      total numeric,
      handicap numeric,
      implied_probability numeric,
      edge numeric,
      expected_value numeric,
      bet_score numeric,
      quality_class text,
      probability_source text,
      used_lambda numeric,
      lambda_home numeric,
      lambda_away numeric,
      lambda_total numeric,
      odd_id bigint,
      meta jsonb,
      selection_key text,
      settlement_status text,
      raw_model_version text,
      calibration_run_id_used bigint,
      bookmaker_id integer,
      correlation_family text,
      calibration_metadata_exists boolean,
      calibration_applied boolean,
      calibration_source text,
      calibration_reason text,
      calibration_wins integer,
      calibration_losses integer,
      calibration_bucket_center numeric,
      calibration_bucket_distance numeric,
      calibration_guard_passed boolean,
      calibration_sample_size integer,
      calibration_reliability_raw numeric,
      calibration_reliability_effective numeric,
      calibration_weight_effective numeric,
      calibration_shift_logit numeric,
      calibration_prob_delta numeric
    )
  ),
  normalized_raw as (
    select
      fixture_id,
      coalesce(card_id, prediction_key) as card_id,
      prediction_key,
      coalesce(scope, 'ft') as scope,
      market_key,
      entity_id,
      team_id,
      side,
      coalesce(direction, selection_key, 'unknown') as direction,
      line,
      expected,
      coalesce(prob, prob_raw, 0) as prob,
      confidence,
      odds_decimal,
      prob_raw,
      prob_cal,
      market_id,
      league_id,
      coalesce(market_family, 'STATS') as market_family,
      selection_label,
      line_key,
      total,
      handicap,
      implied_probability,
      edge,
      expected_value,
      bet_score,
      quality_class,
      coalesce(calibration_sample_size, 0) as calibration_sample_size,
      probability_source,
      used_lambda,
      lambda_home,
      lambda_away,
      lambda_total,
      odd_id,
      coalesce(meta, '{}'::jsonb) as meta,
      selection_key,
      coalesce(settlement_status, 'open') as settlement_status,
      coalesce(raw_model_version, 'ai_stats_v2') as raw_model_version,
      calibration_run_id_used,
      bookmaker_id,
      correlation_family,
      coalesce(calibration_metadata_exists, false) as calibration_metadata_exists,
      coalesce(calibration_applied, false) as calibration_applied,
      calibration_source,
      calibration_reason,
      calibration_wins,
      calibration_losses,
      calibration_bucket_center,
      calibration_bucket_distance,
      calibration_guard_passed,
      calibration_reliability_raw,
      calibration_reliability_effective,
      calibration_weight_effective,
      calibration_shift_logit,
      calibration_prob_delta
    from incoming
    where prediction_key is not null
      and fixture_id is not null
      and odd_id is not null
  ),
  ranked_odd as (
    select
      n.*,
      row_number() over (
        partition by n.odd_id
        order by
          n.expected_value desc nulls last,
          n.edge desc nulls last,
          n.odds_decimal asc nulls last,
          n.confidence desc nulls last,
          n.bet_score desc nulls last,
          n.prediction_key asc nulls last
      ) as odd_rn
    from normalized_raw n
  ),
  dedup_odd as (
    select *
    from ranked_odd
    where odd_rn = 1
  ),
  ranked_key as (
    select
      d.*,
      row_number() over (
        partition by d.prediction_key
        order by
          d.expected_value desc nulls last,
          d.edge desc nulls last,
          d.odds_decimal asc nulls last,
          d.confidence desc nulls last,
          d.bet_score desc nulls last,
          d.odd_id asc nulls last
      ) as key_rn
    from dedup_odd d
  )
  select *
  from ranked_key
  where key_rn = 1;

  perform 'PRAGMA:table: [pg_temp]._ai_stats_v24_emissions_norm(fixture_id integer, card_id text, prediction_key text, scope text, market_key text, entity_id bigint, team_id bigint, side text, direction text, line numeric, expected numeric, prob numeric, confidence numeric, odds_decimal numeric, prob_raw numeric, prob_cal numeric, market_id integer, league_id integer, market_family text, selection_label text, line_key text, total numeric, handicap numeric, implied_probability numeric, edge numeric, expected_value numeric, bet_score numeric, quality_class text, calibration_sample_size integer, probability_source text, used_lambda numeric, lambda_home numeric, lambda_away numeric, lambda_total numeric, odd_id bigint, meta jsonb, selection_key text, settlement_status text, raw_model_version text, calibration_run_id_used bigint, bookmaker_id integer, correlation_family text, calibration_metadata_exists boolean, calibration_applied boolean, calibration_source text, calibration_reason text, calibration_wins integer, calibration_losses integer, calibration_bucket_center numeric, calibration_bucket_distance numeric, calibration_guard_passed boolean, calibration_reliability_raw numeric, calibration_reliability_effective numeric, calibration_weight_effective numeric, calibration_shift_logit numeric, calibration_prob_delta numeric, odd_rn bigint, key_rn bigint)';

  select count(*) into v_input_rows
  from jsonb_to_recordset(coalesce(p_payload, '[]'::jsonb)) as x(
    fixture_id integer,
    prediction_key text,
    odd_id bigint
  )
  where prediction_key is not null
    and fixture_id is not null
    and odd_id is not null;

  select count(*) into v_deduped_rows
  from pg_temp._ai_stats_v24_emissions_norm;

  -- Se in passato la stessa quota e la stessa prediction_key sono finite su due righe diverse,
  -- teniamo la riga agganciata a odd_id e rimuoviamo solo la riga aperta/stale che bloccherebbe l'update.
  with doomed as (
    select pe.id
    from public.prediction_emissions pe
    join pg_temp._ai_stats_v24_emissions_norm n
      on pe.prediction_key = n.prediction_key
     and pe.odd_id is distinct from n.odd_id
    where coalesce(pe.settlement_status, 'open') not in ('win','loss','void','closed')
      and exists (
        select 1
        from public.prediction_emissions pe_odd
        where pe_odd.odd_id = n.odd_id
          and pe_odd.id <> pe.id
      )
  ),
  del as (
    delete from public.prediction_emissions pe
    using doomed d
    where pe.id = d.id
    returning pe.id
  )
  select count(*) into v_deleted_rows from del;

  with upd as (
    update public.prediction_emissions pe
    set
      fixture_id = n.fixture_id,
      card_id = n.card_id,
      prediction_key = n.prediction_key,
      scope = n.scope,
      market_key = n.market_key,
      entity_id = n.entity_id,
      team_id = n.team_id,
      side = n.side,
      direction = n.direction,
      line = n.line,
      expected = n.expected,
      prob = n.prob,
      confidence = n.confidence,
      odds_decimal = n.odds_decimal,
      prob_raw = n.prob_raw,
      prob_cal = n.prob_cal,
      market_id = n.market_id,
      league_id = n.league_id,
      market_family = n.market_family,
      selection_label = n.selection_label,
      line_key = n.line_key,
      total = n.total,
      handicap = n.handicap,
      implied_probability = n.implied_probability,
      edge = n.edge,
      expected_value = n.expected_value,
      bet_score = n.bet_score,
      quality_class = n.quality_class,
      has_calibration = n.calibration_applied,
      calibration_sample_size = n.calibration_sample_size,
      probability_source = n.probability_source,
      used_lambda = n.used_lambda,
      lambda_home = n.lambda_home,
      lambda_away = n.lambda_away,
      lambda_total = n.lambda_total,
      odd_id = n.odd_id,
      meta = n.meta,
      selection_key = n.selection_key,
      settlement_status = case
        when pe.settlement_status in ('win','loss','void','closed') then pe.settlement_status
        else n.settlement_status
      end,
      raw_model_version = n.raw_model_version,
      calibration_run_id_used = n.calibration_run_id_used,
      bookmaker_id = n.bookmaker_id,
      correlation_family = n.correlation_family,
      calibration_metadata_exists = n.calibration_metadata_exists,
      calibration_applied = n.calibration_applied,
      calibration_source = n.calibration_source,
      calibration_reason = n.calibration_reason,
      calibration_wins = n.calibration_wins,
      calibration_losses = n.calibration_losses,
      calibration_bucket_center = n.calibration_bucket_center,
      calibration_bucket_distance = n.calibration_bucket_distance,
      calibration_guard_passed = n.calibration_guard_passed,
      calibration_reliability_raw = n.calibration_reliability_raw,
      calibration_reliability_effective = n.calibration_reliability_effective,
      calibration_weight_effective = n.calibration_weight_effective,
      calibration_shift_logit = n.calibration_shift_logit,
      calibration_prob_delta = n.calibration_prob_delta,
      last_updated = now()
    from pg_temp._ai_stats_v24_emissions_norm n
    where (pe.odd_id = n.odd_id or pe.prediction_key = n.prediction_key)
      and coalesce(pe.settlement_status, 'open') not in ('win','loss','void','closed')
      and not exists (
        select 1 from public.prediction_emissions other
        where other.odd_id = n.odd_id
          and other.id <> pe.id
      )
      and not exists (
        select 1 from public.prediction_emissions other
        where other.prediction_key = n.prediction_key
          and other.id <> pe.id
      )
    returning pe.id
  )
  select count(*) into v_updated_rows from upd;

  with ins as (
    insert into public.prediction_emissions (
      fixture_id,
      card_id,
      prediction_key,
      scope,
      market_key,
      entity_id,
      team_id,
      side,
      direction,
      line,
      expected,
      prob,
      confidence,
      odds_decimal,
      prob_raw,
      prob_cal,
      market_id,
      league_id,
      market_family,
      selection_label,
      line_key,
      total,
      handicap,
      implied_probability,
      edge,
      expected_value,
      bet_score,
      quality_class,
      has_calibration,
      calibration_sample_size,
      probability_source,
      used_lambda,
      lambda_home,
      lambda_away,
      lambda_total,
      odd_id,
      meta,
      selection_key,
      settlement_status,
      raw_model_version,
      calibration_run_id_used,
      bookmaker_id,
      bookmaker_id_at_emit,
      odd_id_at_emit,
      odds_at_emit,
      implied_prob_at_emit,
      emitted_at_first,
      correlation_family,
      calibration_metadata_exists,
      calibration_applied,
      calibration_source,
      calibration_reason,
      calibration_wins,
      calibration_losses,
      calibration_bucket_center,
      calibration_bucket_distance,
      calibration_guard_passed,
      calibration_reliability_raw,
      calibration_reliability_effective,
      calibration_weight_effective,
      calibration_shift_logit,
      calibration_prob_delta
    )
    select
      n.fixture_id,
      n.card_id,
      n.prediction_key,
      n.scope,
      n.market_key,
      n.entity_id,
      n.team_id,
      n.side,
      n.direction,
      n.line,
      n.expected,
      n.prob,
      n.confidence,
      n.odds_decimal,
      n.prob_raw,
      n.prob_cal,
      n.market_id,
      n.league_id,
      n.market_family,
      n.selection_label,
      n.line_key,
      n.total,
      n.handicap,
      n.implied_probability,
      n.edge,
      n.expected_value,
      n.bet_score,
      n.quality_class,
      n.calibration_applied,
      n.calibration_sample_size,
      n.probability_source,
      n.used_lambda,
      n.lambda_home,
      n.lambda_away,
      n.lambda_total,
      n.odd_id,
      n.meta,
      n.selection_key,
      n.settlement_status,
      n.raw_model_version,
      n.calibration_run_id_used,
      n.bookmaker_id,
      n.bookmaker_id,
      n.odd_id,
      n.odds_decimal,
      n.implied_probability,
      now(),
      n.correlation_family,
      n.calibration_metadata_exists,
      n.calibration_applied,
      n.calibration_source,
      n.calibration_reason,
      n.calibration_wins,
      n.calibration_losses,
      n.calibration_bucket_center,
      n.calibration_bucket_distance,
      n.calibration_guard_passed,
      n.calibration_reliability_raw,
      n.calibration_reliability_effective,
      n.calibration_weight_effective,
      n.calibration_shift_logit,
      n.calibration_prob_delta
    from pg_temp._ai_stats_v24_emissions_norm n
    where not exists (
      select 1
      from public.prediction_emissions pe
      where pe.odd_id = n.odd_id
         or pe.prediction_key = n.prediction_key
    )
    on conflict (odd_id) do update set
      fixture_id = excluded.fixture_id,
      card_id = excluded.card_id,
      prediction_key = excluded.prediction_key,
      scope = excluded.scope,
      market_key = excluded.market_key,
      entity_id = excluded.entity_id,
      team_id = excluded.team_id,
      side = excluded.side,
      direction = excluded.direction,
      line = excluded.line,
      expected = excluded.expected,
      prob = excluded.prob,
      confidence = excluded.confidence,
      odds_decimal = excluded.odds_decimal,
      prob_raw = excluded.prob_raw,
      prob_cal = excluded.prob_cal,
      market_id = excluded.market_id,
      league_id = excluded.league_id,
      market_family = excluded.market_family,
      selection_label = excluded.selection_label,
      line_key = excluded.line_key,
      total = excluded.total,
      handicap = excluded.handicap,
      implied_probability = excluded.implied_probability,
      edge = excluded.edge,
      expected_value = excluded.expected_value,
      bet_score = excluded.bet_score,
      quality_class = excluded.quality_class,
      has_calibration = excluded.has_calibration,
      calibration_sample_size = excluded.calibration_sample_size,
      probability_source = excluded.probability_source,
      used_lambda = excluded.used_lambda,
      lambda_home = excluded.lambda_home,
      lambda_away = excluded.lambda_away,
      lambda_total = excluded.lambda_total,
      meta = excluded.meta,
      selection_key = excluded.selection_key,
      settlement_status = excluded.settlement_status,
      raw_model_version = excluded.raw_model_version,
      calibration_run_id_used = excluded.calibration_run_id_used,
      bookmaker_id = excluded.bookmaker_id,
      correlation_family = excluded.correlation_family,
      calibration_metadata_exists = excluded.calibration_metadata_exists,
      calibration_applied = excluded.calibration_applied,
      calibration_source = excluded.calibration_source,
      calibration_reason = excluded.calibration_reason,
      calibration_wins = excluded.calibration_wins,
      calibration_losses = excluded.calibration_losses,
      calibration_bucket_center = excluded.calibration_bucket_center,
      calibration_bucket_distance = excluded.calibration_bucket_distance,
      calibration_guard_passed = excluded.calibration_guard_passed,
      calibration_reliability_raw = excluded.calibration_reliability_raw,
      calibration_reliability_effective = excluded.calibration_reliability_effective,
      calibration_weight_effective = excluded.calibration_weight_effective,
      calibration_shift_logit = excluded.calibration_shift_logit,
      calibration_prob_delta = excluded.calibration_prob_delta,
      last_updated = now()
    where prediction_emissions.settlement_status not in ('win','loss','void','closed')
    returning id
  )
  select count(*) into v_inserted_rows from ins;

  input_rows := v_input_rows;
  deduped_rows := v_deduped_rows;
  duplicate_rows_removed := greatest(v_input_rows - v_deduped_rows, 0);
  updated_rows := v_updated_rows;
  inserted_rows := v_inserted_rows;
  stale_conflict_rows_deleted := v_deleted_rows;
  return next;
end;
$$;
