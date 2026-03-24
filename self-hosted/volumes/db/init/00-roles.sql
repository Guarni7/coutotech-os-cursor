-- ==============================================================
-- Coutotech-OS - Database Roles & Privileges Initialization
-- ==============================================================
-- Creates all roles required by Supabase services and grants
-- the necessary privileges for auth, storage, and REST to
-- run their migrations and operate correctly.
--
-- Execution order (via Docker entrypoint alphabetical sort):
--   00-roles.sql        ← this file (roles, schemas, grants)
--   01-set-passwords.sh ← sets passwords from env vars
-- ==============================================================

-- ========================
-- 1. CREATE ROLES
-- ========================

DO $$
BEGIN
  -- anon (PostgREST unauthenticated)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN NOINHERIT;
  END IF;

  -- authenticated (PostgREST authenticated)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN NOINHERIT;
  END IF;

  -- service_role (internal services, bypasses RLS)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN NOINHERIT BYPASSRLS;
  END IF;

  -- authenticator (PostgREST login role)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticator') THEN
    CREATE ROLE authenticator NOINHERIT LOGIN;
  END IF;

  -- supabase_admin (superuser proxy used by some Supabase tooling)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_admin') THEN
    CREATE ROLE supabase_admin NOINHERIT LOGIN CREATEROLE CREATEDB BYPASSRLS;
  ELSE
    ALTER ROLE supabase_admin NOINHERIT LOGIN CREATEROLE CREATEDB BYPASSRLS;
  END IF;

  -- supabase_auth_admin (GoTrue)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
    CREATE ROLE supabase_auth_admin NOINHERIT LOGIN CREATEROLE CREATEDB;
  ELSE
    ALTER ROLE supabase_auth_admin NOINHERIT LOGIN CREATEROLE CREATEDB;
  END IF;

  -- supabase_storage_admin (Storage API)
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_storage_admin') THEN
    CREATE ROLE supabase_storage_admin NOINHERIT LOGIN CREATEDB;
  ELSE
    ALTER ROLE supabase_storage_admin NOINHERIT LOGIN CREATEDB;
  END IF;

  -- Grant role memberships
  GRANT anon           TO authenticator;
  GRANT authenticated  TO authenticator;
  GRANT service_role   TO authenticator;

  -- Admin roles need membership in postgres for privilege escalation
  GRANT supabase_auth_admin    TO postgres;
  GRANT supabase_storage_admin TO postgres;
  GRANT supabase_admin         TO postgres;
END
$$;

-- ========================
-- 2. ENSURE LOGIN
-- ========================
ALTER ROLE authenticator           LOGIN;
ALTER ROLE supabase_auth_admin     LOGIN;
ALTER ROLE supabase_storage_admin  LOGIN;
ALTER ROLE supabase_admin          LOGIN;

-- ========================
-- 3. SCHEMAS
-- ========================
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS storage;
CREATE SCHEMA IF NOT EXISTS extensions;

-- Transfer ownership so each admin can create tables/run migrations
ALTER SCHEMA auth    OWNER TO supabase_auth_admin;
ALTER SCHEMA storage OWNER TO supabase_storage_admin;

-- ========================
-- 4. DATABASE-LEVEL GRANTS
-- ========================
GRANT CONNECT ON DATABASE postgres TO anon, authenticated, service_role, authenticator, supabase_auth_admin, supabase_storage_admin, supabase_admin;
GRANT CREATE  ON DATABASE postgres TO supabase_auth_admin, supabase_storage_admin, supabase_admin;

-- ========================
-- 5. PUBLIC SCHEMA GRANTS
-- ========================
GRANT USAGE  ON SCHEMA public TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
GRANT CREATE ON SCHEMA public TO supabase_auth_admin, supabase_storage_admin, supabase_admin, postgres;

GRANT ALL ON ALL TABLES    IN SCHEMA public TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
GRANT ALL ON ALL ROUTINES  IN SCHEMA public TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;

-- Future objects created by postgres in public
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES    TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON ROUTINES  TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;

-- Future objects created by auth admin in public
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA public GRANT ALL ON TABLES    TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA public GRANT ALL ON ROUTINES  TO postgres, anon, authenticated, service_role;

-- Future objects created by storage admin in public
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_storage_admin IN SCHEMA public GRANT ALL ON TABLES    TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_storage_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_storage_admin IN SCHEMA public GRANT ALL ON ROUTINES  TO postgres, anon, authenticated, service_role;

-- ========================
-- 6. AUTH SCHEMA GRANTS
-- ========================
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role, postgres, supabase_admin;
GRANT ALL   ON ALL TABLES    IN SCHEMA auth TO supabase_auth_admin, postgres, service_role, supabase_admin;
GRANT ALL   ON ALL SEQUENCES IN SCHEMA auth TO supabase_auth_admin, postgres, service_role, supabase_admin;
GRANT ALL   ON ALL ROUTINES  IN SCHEMA auth TO supabase_auth_admin, postgres, service_role, supabase_admin;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON TABLES    TO postgres, service_role, supabase_admin;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON SEQUENCES TO postgres, service_role, supabase_admin;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON ROUTINES  TO postgres, service_role, supabase_admin;

-- ========================
-- 7. STORAGE SCHEMA GRANTS
-- ========================
GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role, postgres, supabase_admin;
GRANT ALL   ON ALL TABLES    IN SCHEMA storage TO supabase_storage_admin, postgres, service_role, supabase_admin;
GRANT ALL   ON ALL SEQUENCES IN SCHEMA storage TO supabase_storage_admin, postgres, service_role, supabase_admin;
GRANT ALL   ON ALL ROUTINES  IN SCHEMA storage TO supabase_storage_admin, postgres, service_role, supabase_admin;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_storage_admin IN SCHEMA storage GRANT ALL ON TABLES    TO postgres, service_role, supabase_admin;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_storage_admin IN SCHEMA storage GRANT ALL ON SEQUENCES TO postgres, service_role, supabase_admin;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_storage_admin IN SCHEMA storage GRANT ALL ON ROUTINES  TO postgres, service_role, supabase_admin;

-- ========================
-- 8. EXTENSIONS SCHEMA
-- ========================
-- Extensions (uuid-ossp, pgcrypto, pgjwt) are pre-installed by supabase/postgres image.
-- DO NOT create them here — it triggers "permission denied for function pg_read_file".
-- Just grant usage on the schema and existing functions.
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
GRANT ALL ON ALL ROUTINES IN SCHEMA extensions TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
ALTER DEFAULT PRIVILEGES IN SCHEMA extensions GRANT ALL ON ROUTINES TO anon, authenticated, service_role, supabase_auth_admin, supabase_storage_admin, supabase_admin;
