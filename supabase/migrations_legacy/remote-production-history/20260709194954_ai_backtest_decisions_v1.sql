-- Layer decisionale del backtest walk-forward: per ogni fixture x mercato x selezione
-- attacca i segnali empirici as-of, applica gli hard filter predittivi e assegna la classe.
drop table if exists public.ai_backtest_decisions;

create table public.ai_backtest_decisions as
with preds as (
  select fixture_id, league_id, season_id, yr, date, market_key, selection_key, line, p::float8 as p, won
  from public.ai_backtest_predictions

  union all

  -- DRAW_NO_BET derivato dall'1X2 (pareggio = push -> won null)
  select h.fixture_id, h.league_id, h.season_id, h.yr, h.date,
         'DRAW_NO_BET', 'home', null,
         (h.p / nullif(h.p + a.p, 0))::float8,
         case when d.won then null else h.won end
  from public.ai_backtest_predictions h
  join public.ai_backtest_predictions a
    on a.fixture_id = h.fixture_id and a.market_key = 'FULLTIME_RESULT' and a.selection_key = 'away'
  join public.ai_backtest_predictions d
    on d.fixture_id = h.fixture_id and d.market_key = 'FULLTIME_RESULT' and d.selection_key = 'draw'
  where h.market_key = 'FULLTIME_RESULT' and h.selection_key = 'home'

  union all

  select h.fixture_id, h.league_id, h.season_id, h.yr, h.date,
         'DRAW_NO_BET', 'away', null,
         (a.p / nullif(h.p + a.p, 0))::float8,
         case when d.won then null else a.won end
  from public.ai_backtest_predictions h
  join public.ai_backtest_predictions a
    on a.fixture_id = h.fixture_id and a.market_key = 'FULLTIME_RESULT' and a.selection_key = 'away'
  join public.ai_backtest_predictions d
    on d.fixture_id = h.fixture_id and d.market_key = 'FULLTIME_RESULT' and d.selection_key = 'draw'
  where h.market_key = 'FULLTIME_RESULT' and h.selection_key = 'home'
),
joined as (
  select
    pr.*,

    -- rate empirici dell'evento scelto, dalle 6 viste (all/venue/l5 x home/away team)
    case pr.market_key
      when 'GOALS_OVER_UNDER' then
        case when pr.selection_key = 'over'
          then case pr.line when 1.5 then sh.o15_all when 2.5 then sh.o25_all when 3.5 then sh.o35_all end
          else 1 - case pr.line when 1.5 then sh.o15_all when 2.5 then sh.o25_all when 3.5 then sh.o35_all end
        end
      when 'BTTS' then case when pr.selection_key = 'yes' then sh.btts_all else 1 - sh.btts_all end
      when 'FULLTIME_RESULT' then
        case pr.selection_key when 'home' then sh.win_all when 'draw' then sh.draw_all
             else 1 - sh.win_all - sh.draw_all end
      when 'DOUBLE_CHANCE' then
        case pr.selection_key when 'home_draw' then sh.win_all + sh.draw_all
             when 'home_away' then 1 - sh.draw_all
             else 1 - sh.win_all end
      when 'DRAW_NO_BET' then
        case when pr.selection_key = 'home' then sh.win_all / nullif(1 - sh.draw_all, 0)
             else (1 - sh.win_all - sh.draw_all) / nullif(1 - sh.draw_all, 0) end
      when 'HALF_TIME_RESULT' then
        case pr.selection_key when 'home' then sh.win1h_all when 'draw' then sh.draw1h_all
             else 1 - sh.win1h_all - sh.draw1h_all end
      when 'GOALS_OU_1H' then
        case when pr.selection_key = 'over'
          then case pr.line when 0.5 then sh.o05h_all when 1.5 then sh.o15h_all end
          else 1 - case pr.line when 0.5 then sh.o05h_all when 1.5 then sh.o15h_all end
        end
    end as emp_home_all,

    case pr.market_key
      when 'GOALS_OVER_UNDER' then
        case when pr.selection_key = 'over'
          then case pr.line when 1.5 then sa.o15_all when 2.5 then sa.o25_all when 3.5 then sa.o35_all end
          else 1 - case pr.line when 1.5 then sa.o15_all when 2.5 then sa.o25_all when 3.5 then sa.o35_all end
        end
      when 'BTTS' then case when pr.selection_key = 'yes' then sa.btts_all else 1 - sa.btts_all end
      when 'FULLTIME_RESULT' then
        case pr.selection_key when 'home' then 1 - sa.win_all - sa.draw_all when 'draw' then sa.draw_all
             else sa.win_all end
      when 'DOUBLE_CHANCE' then
        case pr.selection_key when 'home_draw' then 1 - sa.win_all
             when 'home_away' then 1 - sa.draw_all
             else sa.win_all + sa.draw_all end
      when 'DRAW_NO_BET' then
        case when pr.selection_key = 'home' then (1 - sa.win_all - sa.draw_all) / nullif(1 - sa.draw_all, 0)
             else sa.win_all / nullif(1 - sa.draw_all, 0) end
      when 'HALF_TIME_RESULT' then
        case pr.selection_key when 'home' then 1 - sa.win1h_all - sa.draw1h_all when 'draw' then sa.draw1h_all
             else sa.win1h_all end
      when 'GOALS_OU_1H' then
        case when pr.selection_key = 'over'
          then case pr.line when 0.5 then sa.o05h_all when 1.5 then sa.o15h_all end
          else 1 - case pr.line when 0.5 then sa.o05h_all when 1.5 then sa.o15h_all end
        end
    end as emp_away_all,

    case pr.market_key
      when 'GOALS_OVER_UNDER' then
        case when pr.selection_key = 'over'
          then case pr.line when 1.5 then sh.o15_ven when 2.5 then sh.o25_ven when 3.5 then sh.o35_ven end
          else 1 - case pr.line when 1.5 then sh.o15_ven when 2.5 then sh.o25_ven when 3.5 then sh.o35_ven end
        end
      when 'BTTS' then case when pr.selection_key = 'yes' then sh.btts_ven else 1 - sh.btts_ven end
      when 'FULLTIME_RESULT' then
        case pr.selection_key when 'home' then sh.win_ven when 'draw' then sh.draw_ven
             else 1 - sh.win_ven - sh.draw_ven end
      when 'DOUBLE_CHANCE' then
        case pr.selection_key when 'home_draw' then sh.win_ven + sh.draw_ven
             when 'home_away' then 1 - sh.draw_ven
             else 1 - sh.win_ven end
      when 'DRAW_NO_BET' then
        case when pr.selection_key = 'home' then sh.win_ven / nullif(1 - sh.draw_ven, 0)
             else (1 - sh.win_ven - sh.draw_ven) / nullif(1 - sh.draw_ven, 0) end
      else null
    end as emp_home_ven,

    case pr.market_key
      when 'GOALS_OVER_UNDER' then
        case when pr.selection_key = 'over'
          then case pr.line when 1.5 then sa.o15_ven when 2.5 then sa.o25_ven when 3.5 then sa.o35_ven end
          else 1 - case pr.line when 1.5 then sa.o15_ven when 2.5 then sa.o25_ven when 3.5 then sa.o35_ven end
        end
      when 'BTTS' then case when pr.selection_key = 'yes' then sa.btts_ven else 1 - sa.btts_ven end
      when 'FULLTIME_RESULT' then
        case pr.selection_key when 'home' then 1 - sa.win_ven - sa.draw_ven when 'draw' then sa.draw_ven
             else sa.win_ven end
      when 'DOUBLE_CHANCE' then
        case pr.selection_key when 'home_draw' then 1 - sa.win_ven
             when 'home_away' then 1 - sa.draw_ven
             else sa.win_ven + sa.draw_ven end
      when 'DRAW_NO_BET' then
        case when pr.selection_key = 'home' then (1 - sa.win_ven - sa.draw_ven) / nullif(1 - sa.draw_ven, 0)
             else sa.win_ven / nullif(1 - sa.draw_ven, 0) end
      else null
    end as emp_away_ven,

    case pr.market_key
      when 'GOALS_OVER_UNDER' then
        case when pr.selection_key = 'over'
          then case pr.line when 1.5 then sh.o15_l5 when 2.5 then sh.o25_l5 when 3.5 then sh.o35_l5 end
          else 1 - case pr.line when 1.5 then sh.o15_l5 when 2.5 then sh.o25_l5 when 3.5 then sh.o35_l5 end
        end
      when 'BTTS' then case when pr.selection_key = 'yes' then sh.btts_l5 else 1 - sh.btts_l5 end
      when 'FULLTIME_RESULT' then
        case pr.selection_key when 'home' then sh.win_l5 when 'draw' then sh.draw_l5
             else 1 - sh.win_l5 - sh.draw_l5 end
      when 'DOUBLE_CHANCE' then
        case pr.selection_key when 'home_draw' then sh.win_l5 + sh.draw_l5
             when 'home_away' then 1 - sh.draw_l5
             else 1 - sh.win_l5 end
      when 'DRAW_NO_BET' then
        case when pr.selection_key = 'home' then sh.win_l5 / nullif(1 - sh.draw_l5, 0)
             else (1 - sh.win_l5 - sh.draw_l5) / nullif(1 - sh.draw_l5, 0) end
      else null
    end as emp_home_l5,

    case pr.market_key
      when 'GOALS_OVER_UNDER' then
        case when pr.selection_key = 'over'
          then case pr.line when 1.5 then sa.o15_l5 when 2.5 then sa.o25_l5 when 3.5 then sa.o35_l5 end
          else 1 - case pr.line when 1.5 then sa.o15_l5 when 2.5 then sa.o25_l5 when 3.5 then sa.o35_l5 end
        end
      when 'BTTS' then case when pr.selection_key = 'yes' then sa.btts_l5 else 1 - sa.btts_l5 end
      when 'FULLTIME_RESULT' then
        case pr.selection_key when 'home' then 1 - sa.win_l5 - sa.draw_l5 when 'draw' then sa.draw_l5
             else sa.win_l5 end
      when 'DOUBLE_CHANCE' then
        case pr.selection_key when 'home_draw' then 1 - sa.win_l5
             when 'home_away' then 1 - sa.draw_l5
             else sa.win_l5 + sa.draw_l5 end
      when 'DRAW_NO_BET' then
        case when pr.selection_key = 'home' then (1 - sa.win_l5 - sa.draw_l5) / nullif(1 - sa.draw_l5, 0)
             else sa.win_l5 / nullif(1 - sa.draw_l5, 0) end
      else null
    end as emp_away_l5,

    case when pr.market_key in ('HALF_TIME_RESULT','GOALS_OU_1H')
         then least(sh.n1h_all, sa.n1h_all)
         else least(sh.n_all, sa.n_all) end as n_min_all,
    least(sh.n_ven, sa.n_ven) as n_min_ven,
    least(sh.n_l5, sa.n_l5) as n_min_l5

  from preds pr
  join public.ai_backtest_signals sh on sh.fixture_id = pr.fixture_id and sh.at_home = true
  join public.ai_backtest_signals sa on sa.fixture_id = pr.fixture_id and sa.at_home = false
),
scored as (
  select j.*,
    (case when j.emp_home_all >= 0.5 then 1 else 0 end +
     case when j.emp_away_all >= 0.5 then 1 else 0 end +
     case when j.emp_home_ven >= 0.5 then 1 else 0 end +
     case when j.emp_away_ven >= 0.5 then 1 else 0 end) as conv_count,
    (case when j.emp_home_all is not null then 1 else 0 end +
     case when j.emp_away_all is not null then 1 else 0 end +
     case when j.emp_home_ven is not null then 1 else 0 end +
     case when j.emp_away_ven is not null then 1 else 0 end) as conv_avail,
    (coalesce(j.emp_home_all, 0) + coalesce(j.emp_away_all, 0))
      / nullif((j.emp_home_all is not null)::int + (j.emp_away_all is not null)::int, 0) as emp_all_avg,
    (coalesce(j.emp_home_l5, 0) + coalesce(j.emp_away_l5, 0))
      / nullif((j.emp_home_l5 is not null)::int + (j.emp_away_l5 is not null)::int, 0) as emp_l5_avg
  from joined j
)
select s.*,
  (s.emp_l5_avg is not null and s.emp_all_avg is not null
   and s.n_min_l5 >= 4 and abs(s.emp_l5_avg - s.emp_all_avg) >= 0.45) as contradiction,

  least(100, greatest(0,
    30 * least(s.n_min_all, 15) / 15.0 +
    30 * s.conv_count / nullif(s.conv_avail, 0) +
    25 * s.p +
    15 * case when s.n_min_ven >= 4 then 1 else 0 end
  )) as confidence_score,

  case
    when s.n_min_all < 6 then 'SKIP'
    when (s.emp_l5_avg is not null and s.emp_all_avg is not null
          and s.n_min_l5 >= 4 and abs(s.emp_l5_avg - s.emp_all_avg) >= 0.45) then 'SKIP'
    when s.p >= 0.75 and s.conv_avail >= 4 and s.conv_count = s.conv_avail
         and s.n_min_all >= 10 and s.n_min_ven >= 4
         and coalesce(s.emp_l5_avg, 0) >= 0.5 then 'BET_PREMIUM'
    when s.p >= 0.68 and s.conv_count >= least(3, s.conv_avail)
         and s.conv_avail >= 2 and s.n_min_all >= 8 then 'BET_SOLIDA'
    when s.p >= 0.60 and s.conv_count >= 2 then 'BET_LEGGERA'
    when s.p >= 0.55 or s.conv_count >= 2 then 'WATCHLIST'
    else 'NO_BET'
  end as decision_class,

  case
    when s.n_min_all < 6 then 'sample_insufficiente'
    when (s.emp_l5_avg is not null and s.emp_all_avg is not null
          and s.n_min_l5 >= 4 and abs(s.emp_l5_avg - s.emp_all_avg) >= 0.45) then 'forma_contraddice_stagione'
    else null
  end as skip_reason
from scored s;

create index ai_backtest_decisions_idx on public.ai_backtest_decisions (market_key, decision_class);
create index ai_backtest_decisions_fx_idx on public.ai_backtest_decisions (fixture_id);;
