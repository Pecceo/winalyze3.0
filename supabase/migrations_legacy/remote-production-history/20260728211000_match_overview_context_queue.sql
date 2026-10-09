create extension if not exists pgmq;
create extension if not exists pg_cron;
create extension if not exists pg_net;
select pgmq.create('match_overview_generation')
where not exists (
  select 1 from pgmq.meta where queue_name = 'match_overview_generation'
);
create or replace function public.match_overview_team_context(
  p_team_id integer,
  p_fixture_id integer,
  p_league_id integer,
  p_season_id integer,
  p_team public.teams,
  p_is_home boolean
)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'team', jsonb_build_object('id', p_team.id, 'name', p_team.name),
    'standing', (select jsonb_build_object('form', s.form, 'played', s.played, 'won', s.won, 'drawn', s.draw, 'lost', s.lost, 'lastUpdated', s.last_updated) from public.standings s where s.team_id = p_team_id and s.league_id is not distinct from p_league_id and s.season_id is not distinct from p_season_id limit 1),
    'season', (select jsonb_build_object('matchesPlayed', raw -> 'matches_played', 'goalsFor', raw -> 'avg_goals_for', 'goalsAgainst', raw -> 'avg_goals_against', 'shotsFor', raw -> 'avg_shots_for', 'shotsAgainst', raw -> 'avg_shots_against', 'shotsOnTargetFor', raw -> 'avg_shots_on_target_for', 'shotsOnTargetAgainst', raw -> 'avg_shots_on_target_against', 'possession', raw -> 'avg_possession', 'cornersFor', raw -> 'avg_corners_for', 'cornersAgainst', raw -> 'avg_corners_against', 'foulsFor', raw -> 'avg_fouls_for', 'foulsAgainst', raw -> 'avg_fouls_against', 'yellowCardsFor', raw -> 'avg_yellow_cards_for', 'redCardsFor', raw -> 'avg_red_cards_for', 'lastUpdated', raw -> 'last_updated') from (select to_jsonb(x) raw from public.team_general_stats x where x.team_id = p_team_id and x.league_id is not distinct from p_league_id and x.season_id is not distinct from p_season_id limit 1) source),
    'role', (select jsonb_build_object('matchesPlayed', raw -> 'matches_played', 'goalsFor', raw -> 'avg_goals_for', 'goalsAgainst', raw -> 'avg_goals_against', 'shotsFor', raw -> 'avg_shots_for', 'shotsAgainst', raw -> 'avg_shots_against', 'shotsOnTargetFor', raw -> 'avg_shots_on_target_for', 'shotsOnTargetAgainst', raw -> 'avg_shots_on_target_against', 'possession', raw -> 'avg_possession', 'cornersFor', raw -> 'avg_corners_for', 'cornersAgainst', raw -> 'avg_corners_against', 'foulsFor', raw -> 'avg_fouls_for', 'foulsAgainst', raw -> 'avg_fouls_against', 'yellowCardsFor', raw -> 'avg_yellow_cards_for', 'redCardsFor', raw -> 'avg_red_cards_for', 'lastUpdated', raw -> 'last_updated') from (select to_jsonb(x) raw from public.team_home_stats x where p_is_home and x.team_id = p_team_id and x.league_id is not distinct from p_league_id and x.season_id is not distinct from p_season_id union all select to_jsonb(x) raw from public.team_away_stats x where not p_is_home and x.team_id = p_team_id and x.league_id is not distinct from p_league_id and x.season_id is not distinct from p_season_id limit 1) source),
    'recentGeneral', (select jsonb_build_object('matchesPlayed', raw -> 'matches_played', 'goalsFor', raw -> 'avg_goals_for', 'goalsAgainst', raw -> 'avg_goals_against', 'shotsFor', raw -> 'avg_shots_for', 'shotsAgainst', raw -> 'avg_shots_against', 'shotsOnTargetFor', raw -> 'avg_shots_on_target_for', 'shotsOnTargetAgainst', raw -> 'avg_shots_on_target_against', 'possession', raw -> 'avg_possession', 'cornersFor', raw -> 'avg_corners_for', 'cornersAgainst', raw -> 'avg_corners_against', 'foulsFor', raw -> 'avg_fouls_for', 'foulsAgainst', raw -> 'avg_fouls_against', 'yellowCardsFor', raw -> 'avg_yellow_cards_for', 'redCardsFor', raw -> 'avg_red_cards_for', 'lastUpdated', raw -> 'last_updated') from (select to_jsonb(x) raw from public.team_last5_general_stats x where x.team_id = p_team_id and x.league_id is not distinct from p_league_id and x.season_id is not distinct from p_season_id limit 1) source),
    'recentRole', (select jsonb_build_object('matchesPlayed', raw -> 'matches_played', 'goalsFor', raw -> 'avg_goals_for', 'goalsAgainst', raw -> 'avg_goals_against', 'shotsFor', raw -> 'avg_shots_for', 'shotsAgainst', raw -> 'avg_shots_against', 'shotsOnTargetFor', raw -> 'avg_shots_on_target_for', 'shotsOnTargetAgainst', raw -> 'avg_shots_on_target_against', 'possession', raw -> 'avg_possession', 'cornersFor', raw -> 'avg_corners_for', 'cornersAgainst', raw -> 'avg_corners_against', 'foulsFor', raw -> 'avg_fouls_for', 'foulsAgainst', raw -> 'avg_fouls_against', 'yellowCardsFor', raw -> 'avg_yellow_cards_for', 'redCardsFor', raw -> 'avg_red_cards_for', 'lastUpdated', raw -> 'last_updated') from (select to_jsonb(x) raw from public.team_last5_home_stats x where p_is_home and x.team_id = p_team_id and x.league_id is not distinct from p_league_id and x.season_id is not distinct from p_season_id union all select to_jsonb(x) raw from public.team_last5_away_stats x where not p_is_home and x.team_id = p_team_id and x.league_id is not distinct from p_league_id and x.season_id is not distinct from p_season_id limit 1) source),
    'sidelined', coalesce((select jsonb_agg(jsonb_build_object('playerId', sl.player_id, 'name', p.name, 'totalMinutesPlayed', pgs.total_minutes_played, 'matchesPlayed', pgs.matches_played, 'lastUpdated', coalesce(sl.updated_at, pgs.last_updated)) order by sl.player_id) from public.sidelined sl left join public.players p on p.id = sl.player_id left join public.type ty on ty.id = sl.type_id left join public.player_general_stats pgs on pgs.player_id = sl.player_id and pgs.team_id = p_team_id and pgs.league_id is not distinct from p_league_id and pgs.season_id is not distinct from p_season_id where sl.fixture_id = p_fixture_id and sl.team_id = p_team_id), '[]'::jsonb),
    'lineupRows', coalesce((select jsonb_agg(jsonb_build_object('playerId', l.player_id, 'typeId', l.type_id, 'typeName', ty.name, 'lastUpdated', l.last_updated) order by l.player_id, l.type_id) from public.lineups l left join public.type ty on ty.id = l.type_id where l.fixture_id = p_fixture_id and l.team_id = p_team_id), '[]'::jsonb)
  );
$$;
create or replace function public.get_match_overview_context(p_fixture_id integer)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with fixture_row as (
    select f.*
    from public.fixtures f
    where f.id = p_fixture_id
      and f.date > now()
      and f.home_team_id is not null and f.away_team_id is not null
      and upper(coalesce(f.status, '')) not in ('FT', 'AET', 'PEN', 'FTP')
      and upper(coalesce(f.status, '')) not like 'FT%'
  ),
  meeting_rows as (
    select previous.*
    from public.fixtures previous
    join fixture_row upcoming on true
    where previous.date < upcoming.date
      and upper(coalesce(previous.status, '')) in ('FT', 'AET', 'PEN', 'FTP')
      and ((previous.home_team_id = upcoming.home_team_id and previous.away_team_id = upcoming.away_team_id)
        or (previous.home_team_id = upcoming.away_team_id and previous.away_team_id = upcoming.home_team_id))
    order by previous.date desc, previous.id desc
    limit 5
  )
  select jsonb_build_object(
    'fixture', jsonb_build_object(
      'id', f.id, 'kickoff', f.date, 'status', f.status, 'leagueId', f.league_id,
      'seasonId', f.season_id, 'homeTeamId', f.home_team_id, 'awayTeamId', f.away_team_id,
      'lastUpdated', f.last_updated
    ),
    'home', public.match_overview_team_context(f.home_team_id, f.id, f.league_id, f.season_id, home_team, true),
    'away', public.match_overview_team_context(f.away_team_id, f.id, f.league_id, f.season_id, away_team, false),
    'leagueAverages', coalesce((select jsonb_agg(jsonb_build_object('statKey', a.stat_key, 'avgHomeFor', a.avg_home_for, 'avgAwayFor', a.avg_away_for, 'avgMatchTotal', a.avg_match_total, 'matches', a.matches_n, 'refreshedAt', a.refreshed_at) order by a.stat_key) from public.ai_stats_league_averages a where a.league_id is not distinct from f.league_id and a.season_id is not distinct from f.season_id), '[]'::jsonb),
    'headToHead', coalesce((select jsonb_agg(jsonb_build_object('fixtureId', m.id, 'kickoff', m.date, 'homeTeamId', m.home_team_id, 'awayTeamId', m.away_team_id, 'scoreHome', m.score_home, 'scoreAway', m.score_away, 'homeKnownStarters', (select count(*) from public.lineups l where l.fixture_id = m.id and l.team_id = m.home_team_id), 'homeRetainedStarters', (select count(*) from public.lineups l join public.players p on p.id = l.player_id and p.team_id = m.home_team_id where l.fixture_id = m.id and l.team_id = m.home_team_id), 'awayKnownStarters', (select count(*) from public.lineups l where l.fixture_id = m.id and l.team_id = m.away_team_id), 'awayRetainedStarters', (select count(*) from public.lineups l join public.players p on p.id = l.player_id and p.team_id = m.away_team_id where l.fixture_id = m.id and l.team_id = m.away_team_id)) order by m.date desc, m.id desc) from meeting_rows m), '[]'::jsonb),
    'recentFixtures', jsonb_build_object(
      'home', coalesce((select jsonb_agg(item order by kickoff desc, "fixtureId" desc) from (select jsonb_build_object('fixtureId', h.id, 'kickoff', h.date, 'teamId', f.home_team_id, 'opponentId', case when h.home_team_id = f.home_team_id then h.away_team_id else h.home_team_id end, 'venue', case when h.home_team_id = f.home_team_id then 'home' else 'away' end) item, h.date kickoff, h.id "fixtureId" from public.fixtures h where h.date < f.date and upper(coalesce(h.status, '')) in ('FT', 'AET', 'PEN', 'FTP') and (h.home_team_id = f.home_team_id or h.away_team_id = f.home_team_id) order by h.date desc, h.id desc limit 6) recent), '[]'::jsonb),
      'away', coalesce((select jsonb_agg(item order by kickoff desc, "fixtureId" desc) from (select jsonb_build_object('fixtureId', a.id, 'kickoff', a.date, 'teamId', f.away_team_id, 'opponentId', case when a.home_team_id = f.away_team_id then a.away_team_id else a.home_team_id end, 'venue', case when a.home_team_id = f.away_team_id then 'home' else 'away' end) item, a.date kickoff, a.id "fixtureId" from public.fixtures a where a.date < f.date and upper(coalesce(a.status, '')) in ('FT', 'AET', 'PEN', 'FTP') and (a.home_team_id = f.away_team_id or a.away_team_id = f.away_team_id) order by a.date desc, a.id desc limit 6) recent), '[]'::jsonb)
    ),
    'missing', array_remove(array[
      case when f.league_id is null then 'fixture.leagueId' end,
      case when f.season_id is null then 'fixture.seasonId' end
    ], null)
  )
  from fixture_row f
  left join public.teams home_team on home_team.id = f.home_team_id
  left join public.teams away_team on away_team.id = f.away_team_id;
$$;
create or replace function public.enqueue_due_match_overviews(p_now timestamptz, p_limit integer)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare queued integer := 0; row record;
begin
  for row in
    with eligible as (
      select f.*
      from public.fixtures f
      where f.date >= p_now + interval '30 minutes'
        and f.home_team_id is not null and f.away_team_id is not null
        and upper(coalesce(f.status, '')) not in ('FT', 'AET', 'PEN', 'FTP')
        and upper(coalesce(f.status, '')) not like 'FT%'
    ), classified as (
      select f.*, case
        when not exists (
          select 1 from public.match_overview_generations g
          where g.fixture_id = f.id and g.status = 'published'
        ) then 'initial'
        when f.date <= p_now + interval '40 minutes'
         and not exists (
           select 1 from public.match_overview_generations g
           where g.fixture_id = f.id and g.refresh_kind = 'final' and g.provider_request_id is not null
         ) then 'final'
        when not exists (
          select 1 from public.match_overview_generations g
          where g.fixture_id = f.id
            and g.provider_request_id is not null
            and g.processing_started_at >= p_now - interval '24 hours'
        ) then 'routine'
        else null
      end as refresh_kind
      from eligible f
    )
    select * from classified
    where refresh_kind is not null
    order by date, id
    limit least(greatest(coalesce(p_limit, 0), 0), 100)
  loop
    perform pgmq.send('match_overview_generation', jsonb_build_object('fixtureId', row.id, 'refreshKind', row.refresh_kind, 'scheduledAt', p_now));
    queued := queued + 1;
  end loop;
  return queued;
end;
$$;
create or replace function public.read_match_overview_jobs(p_batch_size integer, p_visibility_timeout_seconds integer)
returns table(msg_id bigint, read_ct integer, enqueued_at timestamptz, vt timestamptz, message jsonb)
language sql security definer set search_path = public, pg_temp as $$
  select job.msg_id, job.read_ct, job.enqueued_at, job.vt, job.message
  from pgmq.read(
    'match_overview_generation',
    least(greatest(coalesce(p_visibility_timeout_seconds, 30), 30), 300),
    least(greatest(coalesce(p_batch_size, 1), 1), 10)
  ) job
  order by job.msg_id;
$$;
create or replace function public.archive_match_overview_job(p_msg_id bigint)
returns boolean language sql security definer set search_path = public, pg_temp as $$
  select pgmq.archive('match_overview_generation', p_msg_id);
$$;
revoke all on function public.match_overview_team_context(integer, integer, integer, integer, public.teams, boolean) from public, anon, authenticated, service_role;
revoke all on function public.get_match_overview_context(integer) from public, anon, authenticated;
revoke all on function public.enqueue_due_match_overviews(timestamptz, integer) from public, anon, authenticated;
revoke all on function public.read_match_overview_jobs(integer, integer) from public, anon, authenticated;
revoke all on function public.archive_match_overview_job(bigint) from public, anon, authenticated;
grant execute on function public.get_match_overview_context(integer), public.enqueue_due_match_overviews(timestamptz, integer), public.read_match_overview_jobs(integer, integer), public.archive_match_overview_job(bigint) to service_role;
select cron.unschedule(jobid) from cron.job where jobname = 'match-overview-worker';
select cron.schedule('match-overview-worker', '*/5 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'match_overview_worker_url'),
    headers := jsonb_build_object('content-type', 'application/json', 'x-match-overview-worker-token', (select decrypted_secret from vault.decrypted_secrets where name = 'match_overview_worker_token')),
    body := jsonb_build_object('source', 'supabase-cron')
  );
$$);
