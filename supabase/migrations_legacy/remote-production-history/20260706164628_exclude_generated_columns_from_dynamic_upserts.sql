-- Fix: "column avg_cards_for can only be updated to DEFAULT"
-- Le funzioni recompute_* costruiscono la clausola ON CONFLICT DO UPDATE SET
-- leggendo le colonne da information_schema.columns: da quando avg_cards_for /
-- avg_cards_against sono diventate GENERATED ALWAYS (migration cards v2 del 04/07)
-- l'upsert fallisce. Aggiungiamo il filtro is_generated='NEVER' ai due cataloghi.

do $fix$
declare
  src text;
begin
  -- 1) recompute_team_stats_for_team (causa attuale dell'errore)
  select pg_get_functiondef(p.oid) into src
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'recompute_team_stats_for_team';

  if src is null then
    raise exception 'funzione recompute_team_stats_for_team non trovata';
  end if;

  if position('is_generated' in src) = 0 then
    src := replace(src,
      'table_name=''team_general_stats''',
      'table_name=''team_general_stats'' and is_generated=''NEVER''');
    src := replace(src,
      'table_name=''team_last5_general_stats''',
      'table_name=''team_last5_general_stats'' and is_generated=''NEVER''');
    execute src;
  end if;

  -- 2) recompute_player_aggregates_for_player_team (stesso pattern, fix preventivo)
  select pg_get_functiondef(p.oid) into src
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'recompute_player_aggregates_for_player_team';

  if src is not null and position('is_generated' in src) = 0 then
    src := replace(src,
      'table_name=''player_general_stats''',
      'table_name=''player_general_stats'' and is_generated=''NEVER''');
    src := replace(src,
      'table_name=''player_general_stats_per90''',
      'table_name=''player_general_stats_per90'' and is_generated=''NEVER''');
    execute src;
  end if;
end
$fix$;;
