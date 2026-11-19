-- Test-only reconstruction of role state needed by the production history.
-- This is not a production migration and does not claim to recover the original role-creation SQL.
-- The isolated Supabase replay cluster starts without these custom roles.
CREATE ROLE winai_shadow_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT;
CREATE ROLE winai_shadow_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT;
CREATE ROLE winai_shadow_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT;
CREATE ROLE winai_shadow_settlement NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT;

GRANT winai_shadow_owner TO postgres;
