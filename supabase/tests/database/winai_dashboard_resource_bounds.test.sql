begin;

select plan(17);

select is(
  pg_get_function_result('private.get_winai_dashboard_metrics()'::regprocedure),
  'jsonb',
  'bounded dashboard implementation preserves its jsonb result contract'
);

select ok(
  (
    select prosecdef and provolatile = 's'
    from pg_proc
    where oid = 'private.get_winai_dashboard_metrics()'::regprocedure
  ),
  'bounded dashboard implementation remains stable and security definer'
);

select ok(
  (
    select coalesce(proconfig, array[]::text[]) @> array['search_path=pg_catalog']
    from pg_proc
    where oid = 'private.get_winai_dashboard_metrics()'::regprocedure
  ),
  'bounded dashboard implementation pins its search path'
);

select ok(
  position(
    'recent_settled as materialized'
    in lower(pg_get_functiondef('private.get_winai_dashboard_metrics()'::regprocedure))
  ) > 0,
  'settled dashboard input is materialized before downstream work'
);

select ok(
  position(
    'interval ''365 days'''
    in lower(pg_get_functiondef('private.get_winai_dashboard_metrics()'::regprocedure))
  ) > 0,
  'dashboard history has a fixed 365-day horizon'
);

select ok(
  position(
    'limit 500'
    in lower(pg_get_functiondef('private.get_winai_dashboard_metrics()'::regprocedure))
  ) > 0,
  'dashboard history has a fixed 500-row cap'
);

select ok(
  position(
    'limit 500'
    in lower(pg_get_functiondef('private.get_winai_dashboard_metrics()'::regprocedure))
  ) < position(
    'left join public.prediction_ai_calibration_links'
    in lower(pg_get_functiondef('private.get_winai_dashboard_metrics()'::regprocedure))
  ),
  'the history cap is applied before the calibration join'
);

select ok(
  position(
    'limit 24'
    in lower(pg_get_functiondef('private.get_winai_dashboard_metrics()'::regprocedure))
  ) > 0,
  'calibration history has a fixed 24-run cap'
);

select ok(
  to_regclass('public.idx_prediction_ai_dashboard_settled_latest') is not null,
  'dashboard settled-history index exists'
);

select ok(
  (
    select indexrelid::regclass::text = 'idx_prediction_ai_dashboard_settled_latest'
      and indisvalid
      and indpred is not null
    from pg_index
    where indexrelid = 'public.idx_prediction_ai_dashboard_settled_latest'::regclass
  ),
  'dashboard settled-history index is valid and partial'
);

select ok(
  to_regclass('public.idx_prediction_calibration_runs_dashboard_latest') is not null,
  'dashboard recent-calibration index exists'
);

select ok(
  (
    select indexrelid::regclass::text = 'idx_prediction_calibration_runs_dashboard_latest'
      and indisvalid
    from pg_index
    where indexrelid = 'public.idx_prediction_calibration_runs_dashboard_latest'::regclass
  ),
  'dashboard recent-calibration index is valid'
);

create temporary table winai_dashboard_resource_probe on commit drop as
select private.get_winai_dashboard_metrics() as payload;

select ok(
  (select payload ?& array[
    'flatSummary',
    'kellySummary',
    'flatSeries',
    'kellySeries',
    'calibrationRuns'
  ] from winai_dashboard_resource_probe),
  'bounded dashboard preserves all published response keys'
);

select is(
  (
    select count(*)::integer
    from winai_dashboard_resource_probe,
      lateral jsonb_object_keys(payload)
  ),
  5,
  'bounded dashboard adds no incompatible top-level response fields'
);

select ok(
  (
    select jsonb_array_length(payload->'flatSeries') <= 501
      and jsonb_array_length(payload->'kellySeries') <= 501
      and jsonb_array_length(payload->'calibrationRuns') <= 24
    from winai_dashboard_resource_probe
  ),
  'all dashboard JSON arrays stay within their hard bounds'
);

select is(
  (
    select (payload->'flatSummary'->>'betsSettled')::integer
    from winai_dashboard_resource_probe
  ),
  (
    select count(*)::integer
    from (
      select 1
      from public.prediction_ai ai
      where ai.is_winning in ('win', 'loss', 'void')
        and ai.updated_at >= current_timestamp - interval '365 days'
      order by ai.updated_at desc, ai.id desc
      limit 500
    ) expected_recent_settled
  ),
  'flat summary uses exactly the bounded recent settled sample'
);

select ok(
  (select octet_length(payload::text) <= 1048576 from winai_dashboard_resource_probe),
  'bounded dashboard wire response stays below one MiB for the tested dataset'
);

select * from finish();

rollback;
