-- Compare V2 normal-producer dispatch control.
--
-- The GitHub fine-grained token is provisioned separately in Supabase Vault
-- under the fixed name below. Its value must never enter migration history.

create or replace function compare_v2.dispatch_normal_producer(p_trigger_mode text)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_github_token text;
  v_secret_count integer;
  v_request_id bigint;
begin
  if p_trigger_mode is null
     or p_trigger_mode not in ('external_canary', 'external_scheduler') then
    raise exception 'unsupported Compare V2 producer dispatch mode'
      using errcode = '22023';
  end if;

  select min(decrypted_secret), count(*)::integer
    into v_github_token, v_secret_count
  from vault.decrypted_secrets
  where name = 'compare_v2_github_dispatch_token';

  if v_secret_count <> 1
     or v_github_token is null
     or length(v_github_token) = 0 then
    raise exception 'Compare V2 GitHub dispatch credential is unavailable'
      using errcode = '55000';
  end if;

  select net.http_post(
    url := 'https://api.github.com/repos/Pecceo/winalyze3.0/actions/workflows/compare-v2-producer.yml/dispatches',
    body := jsonb_build_object(
      'ref', 'master',
      'inputs', jsonb_build_object('trigger_mode', p_trigger_mode)
    ),
    params := '{}'::jsonb,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_github_token,
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'Content-Type', 'application/json',
      'User-Agent', 'winalyze-compare-v2-scheduler/1.0'
    ),
    timeout_milliseconds := 10000
  ) into v_request_id;

  return v_request_id;
end;
$$;

alter function compare_v2.dispatch_normal_producer(text) owner to postgres;

revoke all on function compare_v2.dispatch_normal_producer(text) from public;
revoke all on function compare_v2.dispatch_normal_producer(text) from anon;
revoke all on function compare_v2.dispatch_normal_producer(text) from authenticated;
revoke all on function compare_v2.dispatch_normal_producer(text) from service_role;
revoke all on function compare_v2.dispatch_normal_producer(text) from compare_v2_producer_runtime;
revoke all on function compare_v2.dispatch_normal_producer(text) from compare_v2_producer_runner_login;
revoke all on function compare_v2.dispatch_normal_producer(text) from compare_v2_shadow_runtime;
revoke all on function compare_v2.dispatch_normal_producer(text) from compare_v2_shadow_runner_login;

grant execute on function compare_v2.dispatch_normal_producer(text) to postgres;

comment on function compare_v2.dispatch_normal_producer(text) is
  'Dispatches one fixed Compare V2 producer mode to the pinned GitHub workflow via pg_net; postgres control-plane only.';
