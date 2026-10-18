-- C-B3 role bootstrap. Keep these service principals passwordless and non-login;
-- application access is granted through separately governed runner roles.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_shadow_owner') THEN
    CREATE ROLE winai_shadow_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_shadow_reader') THEN
    CREATE ROLE winai_shadow_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_shadow_writer') THEN
    CREATE ROLE winai_shadow_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_shadow_settlement') THEN
    CREATE ROLE winai_shadow_settlement NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
  END IF;
END;
$$;

-- The migration executor is postgres; ownership changes below require an
-- explicit membership so postgres can SET ROLE to the non-login owner.
GRANT winai_shadow_owner TO postgres;
