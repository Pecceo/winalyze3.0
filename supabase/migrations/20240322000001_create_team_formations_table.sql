CREATE TABLE IF NOT EXISTS team_formations (
  id BIGSERIAL PRIMARY KEY,
  team_id BIGINT NOT NULL,
  fixture_id BIGINT NOT NULL,
  formation VARCHAR(10) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(team_id, fixture_id)
);

CREATE INDEX IF NOT EXISTS idx_team_formations_team_id ON team_formations(team_id);
CREATE INDEX IF NOT EXISTS idx_team_formations_fixture_id ON team_formations(fixture_id);

alter publication supabase_realtime add table team_formations;