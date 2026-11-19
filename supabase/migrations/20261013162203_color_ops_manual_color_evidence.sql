ALTER TABLE color_ops.team_color_audit ADD COLUMN IF NOT EXISTS manual_source_url text; ALTER TABLE color_ops.team_color_audit ADD COLUMN IF NOT EXISTS manual_verified_at timestamptz;
