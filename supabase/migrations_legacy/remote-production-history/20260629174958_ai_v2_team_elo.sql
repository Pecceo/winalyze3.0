-- Power rating Elo per (lega, stagione) dai risultati storici. Copertura 100%.
CREATE TABLE IF NOT EXISTS public.team_elo (
  team_id    integer NOT NULL,
  league_id  integer NOT NULL,
  season_id  integer NOT NULL,
  elo        numeric NOT NULL,
  games      integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, league_id, season_id)
);
ALTER TABLE public.team_elo ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.team_elo IS 'Elo per squadra/lega/stagione. Ricostruito da fn_rebuild_team_elo (batch).';

CREATE OR REPLACE FUNCTION public.fn_rebuild_team_elo(
  p_k numeric DEFAULT 20, p_hfa numeric DEFAULT 60, p_base numeric DEFAULT 1500
) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  r record; v_eh numeric; v_ea numeric; v_exp numeric; v_act numeric; v_count int := 0;
BEGIN
  CREATE TEMP TABLE _elo(team_id int, league_id int, season_id int, elo numeric, games int,
    PRIMARY KEY(team_id, league_id, season_id)) ON COMMIT DROP;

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

SELECT public.fn_rebuild_team_elo();;
