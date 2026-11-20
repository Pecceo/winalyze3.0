-- CI-only reconstruction of a production role required by an applied historical migration.
-- The original CREATE ROLE statement was not recovered. This file is never applied remotely.
-- LOGIN/NOINHERIT and the absence of elevated attributes were observed on 2026-11-19.
-- NOLOGIN is an intentional CI-only security restriction; this does not reproduce role authentication.
CREATE ROLE winai_shots_sot_paper_writer
  NOLOGIN
  NOINHERIT
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;
