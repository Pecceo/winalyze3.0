-- Cartellini totali (gialli+rossi) allineati alla definizione usata dal settlement.
-- Il modello AI Stats legge avg_cards_for/against come primo alias.
do $$
declare t text;
begin
  foreach t in array array[
    'team_general_stats','team_home_stats','team_away_stats',
    'team_last5_general_stats','team_last5_home_stats','team_last5_away_stats',
    'team_last10_general_stats','team_last10_home_stats','team_last10_away_stats'
  ]
  loop
    execute format(
      'alter table public.%I
         add column if not exists avg_cards_for numeric
           generated always as (case when avg_yellow_cards_for is null then null
                                     else avg_yellow_cards_for + coalesce(avg_red_cards_for, 0) end) stored,
         add column if not exists avg_cards_against numeric
           generated always as (case when avg_yellow_cards_against is null then null
                                     else avg_yellow_cards_against + coalesce(avg_red_cards_against, 0) end) stored',
      t);
  end loop;
end $$;;
