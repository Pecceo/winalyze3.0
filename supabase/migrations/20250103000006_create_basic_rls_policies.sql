-- Enable public read access for main tables
-- This allows the app to read data while keeping RLS enabled

-- Policy for leagues table
DROP POLICY IF EXISTS "Allow public read access" ON leagues;
CREATE POLICY "Allow public read access"
ON leagues FOR SELECT
USING (true);

-- Policy for countries table
DROP POLICY IF EXISTS "Allow public read access" ON countries;
CREATE POLICY "Allow public read access"
ON countries FOR SELECT
USING (true);

-- Policy for teams table
DROP POLICY IF EXISTS "Allow public read access" ON teams;
CREATE POLICY "Allow public read access"
ON teams FOR SELECT
USING (true);

-- Policy for fixtures table
DROP POLICY IF EXISTS "Allow public read access" ON fixtures;
CREATE POLICY "Allow public read access"
ON fixtures FOR SELECT
USING (true);

-- Policy for players table
DROP POLICY IF EXISTS "Allow public read access" ON players;
CREATE POLICY "Allow public read access"
ON players FOR SELECT
USING (true);

-- Policy for events table
DROP POLICY IF EXISTS "Allow public read access" ON events;
CREATE POLICY "Allow public read access"
ON events FOR SELECT
USING (true);

-- Policy for lineups table
DROP POLICY IF EXISTS "Allow public read access" ON lineups;
CREATE POLICY "Allow public read access"
ON lineups FOR SELECT
USING (true);

-- Policy for match_statistics table
DROP POLICY IF EXISTS "Allow public read access" ON match_statistics;
CREATE POLICY "Allow public read access"
ON match_statistics FOR SELECT
USING (true);

-- Policy for referees table
DROP POLICY IF EXISTS "Allow public read access" ON referees;
CREATE POLICY "Allow public read access"
ON referees FOR SELECT
USING (true);

-- Policy for type table (for events)
DROP POLICY IF EXISTS "Allow public read access" ON type;
CREATE POLICY "Allow public read access"
ON type FOR SELECT
USING (true);

-- Add policies for team stats tables
DROP POLICY IF EXISTS "Allow public read access" ON team_home_stats;
CREATE POLICY "Allow public read access"
ON team_home_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON team_away_stats;
CREATE POLICY "Allow public read access"
ON team_away_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON team_last5_home_stats;
CREATE POLICY "Allow public read access"
ON team_last5_home_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON team_last5_away_stats;
CREATE POLICY "Allow public read access"
ON team_last5_away_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON team_last10_home_stats;
CREATE POLICY "Allow public read access"
ON team_last10_home_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON team_last10_away_stats;
CREATE POLICY "Allow public read access"
ON team_last10_away_stats FOR SELECT
USING (true);

-- Add policies for player stats tables
DROP POLICY IF EXISTS "Allow public read access" ON player_home_stats;
CREATE POLICY "Allow public read access"
ON player_home_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON player_away_stats;
CREATE POLICY "Allow public read access"
ON player_away_stats FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON player_home_stats_per90;
CREATE POLICY "Allow public read access"
ON player_home_stats_per90 FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public read access" ON player_away_stats_per90;
CREATE POLICY "Allow public read access"
ON player_away_stats_per90 FOR SELECT
USING (true);
