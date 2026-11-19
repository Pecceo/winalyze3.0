-- CI-only reconstruction of a production role required by an applied historical migration.
-- The original CREATE ROLE statement was not recovered. This file is never applied remotely.
-- LOGIN/NOINHERIT and the absence of elevated attributes were observed on 2026-11-19.
-- PASSWORD NULL means no password credential is included; the CI runner is separately isolated.
CREATE ROLE winai_shots_sot_paper_writer
  LOGIN
  NOINHERIT
  PASSWORD NULL
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;
