create or replace view public.home_leagues_with_colors
with (security_invoker = true)
as
select
  league.id,
  league.name,
  league.logo,
  league.current_season_name,
  country.id as country_id,
  country.name as country_name,
  country.flag_image as country_flag,
  country.code as country_code,
  country.continent as country_continent,
  colors.background_color
from public.leagues league
left join public.countries country
  on country.id = league.country
left join public.league_colors colors
  on colors.id = league.id;

comment on view public.home_leagues_with_colors is
  'Read model for homepage league cards and country grouping. Returns league identity, country facts, and optional background color; filtering, URL validation, favorites, and rendering remain in TypeScript.';

grant select on public.home_leagues_with_colors to anon;
grant select on public.home_leagues_with_colors to authenticated;
grant select on public.home_leagues_with_colors to service_role;
