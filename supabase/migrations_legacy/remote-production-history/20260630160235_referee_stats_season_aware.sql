-- Schema: add season_id + re-key (tables are 100% derived -> truncate, rebuilt after)
ALTER TABLE public.referee_statistics      ADD COLUMN IF NOT EXISTS season_id integer;
ALTER TABLE public.referee_team_statistics ADD COLUMN IF NOT EXISTS season_id integer;

TRUNCATE public.referee_statistics;
TRUNCATE public.referee_team_statistics;

ALTER TABLE public.referee_statistics      ALTER COLUMN season_id SET NOT NULL;
ALTER TABLE public.referee_team_statistics ALTER COLUMN season_id SET NOT NULL;

ALTER TABLE public.referee_statistics      DROP CONSTRAINT referee_statistics_pkey;
ALTER TABLE public.referee_statistics      ADD  CONSTRAINT referee_statistics_pkey
  PRIMARY KEY (referee_id, league_id, season_id);

ALTER TABLE public.referee_team_statistics DROP CONSTRAINT referee_team_statistics_pkey;
ALTER TABLE public.referee_team_statistics ADD  CONSTRAINT referee_team_statistics_pkey
  PRIMARY KEY (referee_id, team_id, league_id, season_id);

ALTER TABLE public.referee_statistics
  ADD CONSTRAINT referee_statistics_season_fk
  FOREIGN KEY (season_id) REFERENCES public.seasons(id) ON DELETE CASCADE;
ALTER TABLE public.referee_team_statistics
  ADD CONSTRAINT referee_team_statistics_season_fk
  FOREIGN KEY (season_id) REFERENCES public.seasons(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_ref_stats_league_season
  ON public.referee_statistics(league_id, season_id);
CREATE INDEX IF NOT EXISTS idx_ref_team_stats_team_league_season
  ON public.referee_team_statistics(team_id, league_id, season_id);

-- Functions: season-aware. Drop legacy/old-arity first.
DROP FUNCTION IF EXISTS public.refresh_referee_statistics_row(integer, integer);
DROP FUNCTION IF EXISTS public.refresh_referee_team_statistics_row(integer, integer, integer);
DROP FUNCTION IF EXISTS public.refresh_referee_statistics_key(integer, integer);
DROP FUNCTION IF EXISTS public.refresh_referee_team_statistics_key(integer, integer, integer);

CREATE FUNCTION public.refresh_referee_statistics_key(
  p_referee_id integer, p_league_id integer, p_season_id integer)
RETURNS void LANGUAGE plpgsql AS $fn$
DECLARE v record;
BEGIN
  IF p_referee_id IS NULL OR p_league_id IS NULL OR p_season_id IS NULL THEN RETURN; END IF;
  SELECT count(*)::int AS mc,
    round(avg(ms.fouls_home::numeric),2) fh, round(avg(ms.fouls_away::numeric),2) fa,
    round(avg((coalesce(ms.fouls_home,0)+coalesce(ms.fouls_away,0))::numeric),2) fpm,
    round(avg(ms.yellow_cards_home::numeric),2) yh, round(avg(ms.yellow_cards_away::numeric),2) ya,
    round(avg((coalesce(ms.yellow_cards_home,0)+coalesce(ms.yellow_cards_away,0))::numeric),2) ypm,
    round(avg(ms.red_cards_home::numeric),2) rh, round(avg(ms.red_cards_away::numeric),2) ra,
    round(avg((coalesce(ms.red_cards_home,0)+coalesce(ms.red_cards_away,0))::numeric),2) rpm
  INTO v
  FROM public.fixtures f JOIN public.match_statistics ms ON ms.fixture_id=f.id
  WHERE f.referee_id=p_referee_id AND f.league_id=p_league_id AND f.season_id=p_season_id
    AND upper(coalesce(f.status,'')) IN ('FT','AET','PEN','FT_PEN','FINAL','FINISHED');

  IF coalesce(v.mc,0)=0 THEN
    DELETE FROM public.referee_statistics
    WHERE referee_id=p_referee_id AND league_id=p_league_id AND season_id=p_season_id;
    RETURN;
  END IF;

  INSERT INTO public.referee_statistics(
    referee_id,league_id,season_id,matches_count,
    avg_fouls_home,avg_fouls_away,avg_fouls_per_match,
    avg_yellow_cards_home,avg_yellow_cards_away,avg_yellow_cards_per_match,
    avg_red_cards_home,avg_red_cards_away,avg_red_cards_per_match,updated_at)
  VALUES (p_referee_id,p_league_id,p_season_id,v.mc,
    v.fh,v.fa,v.fpm,v.yh,v.ya,v.ypm,v.rh,v.ra,v.rpm,now())
  ON CONFLICT (referee_id,league_id,season_id) DO UPDATE SET
    matches_count=excluded.matches_count,
    avg_fouls_home=excluded.avg_fouls_home, avg_fouls_away=excluded.avg_fouls_away,
    avg_fouls_per_match=excluded.avg_fouls_per_match,
    avg_yellow_cards_home=excluded.avg_yellow_cards_home, avg_yellow_cards_away=excluded.avg_yellow_cards_away,
    avg_yellow_cards_per_match=excluded.avg_yellow_cards_per_match,
    avg_red_cards_home=excluded.avg_red_cards_home, avg_red_cards_away=excluded.avg_red_cards_away,
    avg_red_cards_per_match=excluded.avg_red_cards_per_match, updated_at=now();
END; $fn$;

CREATE FUNCTION public.refresh_referee_team_statistics_key(
  p_referee_id integer, p_team_id integer, p_league_id integer, p_season_id integer)
RETURNS void LANGUAGE plpgsql AS $fn$
DECLARE v record;
BEGIN
  IF p_referee_id IS NULL OR p_team_id IS NULL OR p_league_id IS NULL OR p_season_id IS NULL THEN RETURN; END IF;
  WITH base AS (
    SELECT 1 mc,1 mh,0 ma, ms.fouls_home::numeric fh, NULL::numeric fa, ms.fouls_home::numeric ft,
           ms.yellow_cards_home::numeric yh, NULL::numeric ya, ms.yellow_cards_home::numeric yt,
           ms.red_cards_home::numeric rh, NULL::numeric ra, ms.red_cards_home::numeric rt
    FROM public.fixtures f JOIN public.match_statistics ms ON ms.fixture_id=f.id
    WHERE f.referee_id=p_referee_id AND f.league_id=p_league_id AND f.season_id=p_season_id
      AND f.home_team_id=p_team_id
      AND upper(coalesce(f.status,'')) IN ('FT','AET','PEN','FT_PEN','FINAL','FINISHED')
    UNION ALL
    SELECT 1,0,1, NULL::numeric, ms.fouls_away::numeric, ms.fouls_away::numeric,
           NULL::numeric, ms.yellow_cards_away::numeric, ms.yellow_cards_away::numeric,
           NULL::numeric, ms.red_cards_away::numeric, ms.red_cards_away::numeric
    FROM public.fixtures f JOIN public.match_statistics ms ON ms.fixture_id=f.id
    WHERE f.referee_id=p_referee_id AND f.league_id=p_league_id AND f.season_id=p_season_id
      AND f.away_team_id=p_team_id
      AND upper(coalesce(f.status,'')) IN ('FT','AET','PEN','FT_PEN','FINAL','FINISHED')
  )
  SELECT sum(mc)::int mc, sum(mh)::int mh, sum(ma)::int ma,
    round(avg(fh),2) fh, round(avg(fa),2) fa, round(avg(ft),2) ft,
    round(avg(yh),2) yh, round(avg(ya),2) ya, round(avg(yt),2) yt,
    round(avg(rh),2) rh, round(avg(ra),2) ra, round(avg(rt),2) rt
  INTO v FROM base;

  IF coalesce(v.mc,0)=0 THEN
    DELETE FROM public.referee_team_statistics
    WHERE referee_id=p_referee_id AND team_id=p_team_id AND league_id=p_league_id AND season_id=p_season_id;
    RETURN;
  END IF;

  INSERT INTO public.referee_team_statistics(
    referee_id,team_id,league_id,season_id,matches_count,matches_home,matches_away,
    avg_fouls_home,avg_fouls_away,avg_fouls_total,
    avg_yellow_cards_home,avg_yellow_cards_away,avg_yellow_cards_total,
    avg_red_cards_home,avg_red_cards_away,avg_red_cards_total,updated_at)
  VALUES (p_referee_id,p_team_id,p_league_id,p_season_id,v.mc,v.mh,v.ma,
    v.fh,v.fa,v.ft,v.yh,v.ya,v.yt,v.rh,v.ra,v.rt,now())
  ON CONFLICT (referee_id,team_id,league_id,season_id) DO UPDATE SET
    matches_count=excluded.matches_count, matches_home=excluded.matches_home, matches_away=excluded.matches_away,
    avg_fouls_home=excluded.avg_fouls_home, avg_fouls_away=excluded.avg_fouls_away, avg_fouls_total=excluded.avg_fouls_total,
    avg_yellow_cards_home=excluded.avg_yellow_cards_home, avg_yellow_cards_away=excluded.avg_yellow_cards_away, avg_yellow_cards_total=excluded.avg_yellow_cards_total,
    avg_red_cards_home=excluded.avg_red_cards_home, avg_red_cards_away=excluded.avg_red_cards_away, avg_red_cards_total=excluded.avg_red_cards_total,
    updated_at=now();
END; $fn$;

CREATE OR REPLACE FUNCTION public.refresh_referee_stats_for_fixture(p_fixture_id integer)
RETURNS void LANGUAGE plpgsql AS $fn$
DECLARE v record;
BEGIN
  SELECT id, referee_id, league_id, season_id, home_team_id, away_team_id
  INTO v FROM public.fixtures WHERE id=p_fixture_id;
  IF NOT FOUND THEN RETURN; END IF;
  PERFORM public.refresh_referee_statistics_key(v.referee_id, v.league_id, v.season_id);
  PERFORM public.refresh_referee_team_statistics_key(v.referee_id, v.home_team_id, v.league_id, v.season_id);
  PERFORM public.refresh_referee_team_statistics_key(v.referee_id, v.away_team_id, v.league_id, v.season_id);
END; $fn$;

CREATE OR REPLACE FUNCTION public.trg_ref_stats_fix_after_update_referee()
RETURNS trigger LANGUAGE plpgsql AS $fn$
BEGIN
  IF new.referee_id IS DISTINCT FROM old.referee_id
     OR new.league_id IS DISTINCT FROM old.league_id
     OR new.season_id IS DISTINCT FROM old.season_id
     OR new.home_team_id IS DISTINCT FROM old.home_team_id
     OR new.away_team_id IS DISTINCT FROM old.away_team_id
     OR new.status IS DISTINCT FROM old.status
  THEN
    PERFORM public.refresh_referee_statistics_key(old.referee_id, old.league_id, old.season_id);
    PERFORM public.refresh_referee_team_statistics_key(old.referee_id, old.home_team_id, old.league_id, old.season_id);
    PERFORM public.refresh_referee_team_statistics_key(old.referee_id, old.away_team_id, old.league_id, old.season_id);
    PERFORM public.refresh_referee_statistics_key(new.referee_id, new.league_id, new.season_id);
    PERFORM public.refresh_referee_team_statistics_key(new.referee_id, new.home_team_id, new.league_id, new.season_id);
    PERFORM public.refresh_referee_team_statistics_key(new.referee_id, new.away_team_id, new.league_id, new.season_id);
  END IF;
  RETURN NULL;
END; $fn$;;
