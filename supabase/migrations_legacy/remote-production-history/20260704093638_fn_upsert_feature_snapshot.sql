-- Snapshot delle feature pre-match usate dal modello, per abilitare backtest/replay storici.
-- Chiamata dal workflow "AI 2.0 - Single Fixture" con il jsonb del contesto
-- (output di get_fixture_value_context_v2). Delete+insert: si tiene l'ULTIMO stato pre-match
-- (l'orchestrator non processa piu fixture gia' iniziate, quindi = stato piu' vicino al kickoff).
create or replace function public.fn_upsert_feature_snapshot(p_ctx jsonb)
returns void
language plpgsql
as $function$
declare
  v_row public.feature_snapshots;
begin
  v_row := jsonb_populate_record(null::public.feature_snapshots, p_ctx);

  if v_row.fixture_id is null then
    return;
  end if;

  v_row.captured_at := now();

  delete from public.feature_snapshots where fixture_id = v_row.fixture_id;
  insert into public.feature_snapshots select (v_row).*;
end;
$function$;;
