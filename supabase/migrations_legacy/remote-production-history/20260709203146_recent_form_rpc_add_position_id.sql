-- Additive: get_players_recent_form ritorna anche position_id del giocatore
-- (serve al client per applicare i prior di ruolo nel modello props).
drop function if exists public.get_players_recent_form(integer[], integer);
create or replace function public.get_players_recent_form(
  p_player_ids integer[],
  p_last_n integer default 15
)
returns table (
  player_id integer,
  position_id integer,
  fixture_id integer,
  fixture_date timestamptz,
  is_home boolean,
  minutes_played integer,
  fouls integer,
  fouls_drawn integer,
  tackles integer,
  yellow_cards integer,
  red_cards integer
)
language sql
stable
as $$
  select r.player_id,
         r.position_id,
         r.fixture_id,
         r.fixture_date,
         r.is_home,
         r.minutes_played,
         r.fouls,
         r.fouls_drawn,
         r.tackles,
         r.yellow_cards,
         r.red_cards
  from unnest(p_player_ids) as pid
  cross join lateral (
    select psm.player_id,
           p.position_id,
           psm.fixture_id,
           f.date as fixture_date,
           (psm.player_team_id = f.home_team_id) as is_home,
           psm.minutes_played,
           coalesce(psm.fouls, 0) as fouls,
           coalesce(psm.fouls_drawn, 0) as fouls_drawn,
           coalesce(psm.tackles, 0) as tackles,
           coalesce(psm.yellow_cards, 0) as yellow_cards,
           coalesce(psm.red_cards, 0) as red_cards
    from public.player_stats_match psm
    join public.fixtures f on f.id = psm.fixture_id
    left join public.players p on p.id = psm.player_id
    where psm.player_id = pid
      and f.date < now()
      and psm.minutes_played is not null
      and psm.minutes_played > 0
    order by f.date desc
    limit least(greatest(coalesce(p_last_n, 15), 1), 30)
  ) r;
$$;

grant execute on function public.get_players_recent_form(integer[], integer) to anon, authenticated;;
