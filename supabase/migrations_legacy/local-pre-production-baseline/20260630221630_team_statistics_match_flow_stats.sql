create or replace view public.team_match_flow_stats
with (security_invoker = true) as
with side_rows as (
  select
    f.home_team_id as team_id,
    f.league_id,
    f.season_id,
    'home'::text as venue,
    ms.fixture_id,
    ms.attacks_home as attacks_for,
    ms.attacks_away as attacks_against,
    ms.dangerous_attacks_home as dangerous_attacks_for,
    ms.dangerous_attacks_away as dangerous_attacks_against,
    ms.passes_home as passes_for,
    ms.passes_away as passes_against,
    ms.accurate_passes_home as accurate_passes_for,
    ms.accurate_passes_away as accurate_passes_against,
    ms.total_crosses_home as crosses_for,
    ms.total_crosses_away as crosses_against,
    ms.accurate_crosses_home as accurate_crosses_for,
    ms.accurate_crosses_away as accurate_crosses_against,
    ms.big_chances_home as big_chances_for,
    ms.big_chances_away as big_chances_against,
    ms.big_chances_missed_home as big_chances_missed_for,
    ms.big_chances_missed_away as big_chances_missed_against
  from public.match_statistics ms
  join public.fixtures f on f.id = ms.fixture_id
  where f.home_team_id is not null
    and f.status in ('FT', 'AET', 'FT_PEN')

  union all

  select
    f.away_team_id as team_id,
    f.league_id,
    f.season_id,
    'away'::text as venue,
    ms.fixture_id,
    ms.attacks_away as attacks_for,
    ms.attacks_home as attacks_against,
    ms.dangerous_attacks_away as dangerous_attacks_for,
    ms.dangerous_attacks_home as dangerous_attacks_against,
    ms.passes_away as passes_for,
    ms.passes_home as passes_against,
    ms.accurate_passes_away as accurate_passes_for,
    ms.accurate_passes_home as accurate_passes_against,
    ms.total_crosses_away as crosses_for,
    ms.total_crosses_home as crosses_against,
    ms.accurate_crosses_away as accurate_crosses_for,
    ms.accurate_crosses_home as accurate_crosses_against,
    ms.big_chances_away as big_chances_for,
    ms.big_chances_home as big_chances_against,
    ms.big_chances_missed_away as big_chances_missed_for,
    ms.big_chances_missed_home as big_chances_missed_against
  from public.match_statistics ms
  join public.fixtures f on f.id = ms.fixture_id
  where f.away_team_id is not null
    and f.status in ('FT', 'AET', 'FT_PEN')
),
grouped as (
  select * from side_rows

  union all

  select
    team_id,
    league_id,
    season_id,
    'general'::text as venue,
    fixture_id,
    attacks_for,
    attacks_against,
    dangerous_attacks_for,
    dangerous_attacks_against,
    passes_for,
    passes_against,
    accurate_passes_for,
    accurate_passes_against,
    crosses_for,
    crosses_against,
    accurate_crosses_for,
    accurate_crosses_against,
    big_chances_for,
    big_chances_against,
    big_chances_missed_for,
    big_chances_missed_against
  from side_rows
)
select
  team_id,
  league_id,
  season_id,
  venue,
  count(*)::integer as matches_played,
  avg(attacks_for)::numeric as avg_attacks_for,
  avg(attacks_against)::numeric as avg_attacks_against,
  avg(dangerous_attacks_for)::numeric as avg_dangerous_attacks_for,
  avg(dangerous_attacks_against)::numeric as avg_dangerous_attacks_against,
  avg(passes_for)::numeric as avg_passes_for,
  avg(passes_against)::numeric as avg_passes_against,
  avg(accurate_passes_for)::numeric as avg_accurate_passes_for,
  avg(accurate_passes_against)::numeric as avg_accurate_passes_against,
  case
    when sum(passes_for) > 0 then (sum(accurate_passes_for)::numeric / sum(passes_for)::numeric) * 100
    else null
  end as pass_accuracy_for_pct,
  case
    when sum(passes_against) > 0 then (sum(accurate_passes_against)::numeric / sum(passes_against)::numeric) * 100
    else null
  end as pass_accuracy_against_pct,
  avg(crosses_for)::numeric as avg_crosses_for,
  avg(crosses_against)::numeric as avg_crosses_against,
  avg(accurate_crosses_for)::numeric as avg_accurate_crosses_for,
  avg(accurate_crosses_against)::numeric as avg_accurate_crosses_against,
  case
    when sum(crosses_for) > 0 then (sum(accurate_crosses_for)::numeric / sum(crosses_for)::numeric) * 100
    else null
  end as cross_accuracy_for_pct,
  case
    when sum(crosses_against) > 0 then (sum(accurate_crosses_against)::numeric / sum(crosses_against)::numeric) * 100
    else null
  end as cross_accuracy_against_pct,
  avg(big_chances_for)::numeric as avg_big_chances_for,
  avg(big_chances_against)::numeric as avg_big_chances_against,
  avg(big_chances_missed_for)::numeric as avg_big_chances_missed_for,
  avg(big_chances_missed_against)::numeric as avg_big_chances_missed_against
from grouped
group by team_id, league_id, season_id, venue;

grant select on public.team_match_flow_stats to anon, authenticated;
