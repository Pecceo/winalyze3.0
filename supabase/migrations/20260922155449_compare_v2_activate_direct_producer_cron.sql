do $migration$
declare
  v_job_id bigint;
begin
  if exists (
    select 1
    from cron.job
    where jobname <> 'compare-v2-producer-dispatch'
      and (
        command ilike '%dispatch_normal_producer%'
        or jobname ilike '%compare%v2%producer%'
      )
  ) then
    raise exception 'another Compare V2 producer scheduler already exists';
  end if;

  if exists (
    select 1 from cron.job where jobname = 'compare-v2-producer-dispatch'
  ) then
    raise exception 'Compare V2 producer scheduler already exists';
  end if;

  select cron.schedule(
    'compare-v2-producer-dispatch',
    '7,22,37,52 * * * *',
    $command$select compare_v2.dispatch_normal_producer('external_scheduler');$command$
  ) into v_job_id;

  if v_job_id is null then
    raise exception 'Compare V2 producer scheduler was not created';
  end if;
end
$migration$;
