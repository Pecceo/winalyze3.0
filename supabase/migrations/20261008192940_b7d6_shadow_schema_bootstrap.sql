-- B7D6 private processing schema bootstrap. The schema is intentionally not
-- exposed through PostgREST; later migrations add narrowly scoped grants.
CREATE SCHEMA IF NOT EXISTS shadow;
ALTER SCHEMA shadow OWNER TO postgres;
