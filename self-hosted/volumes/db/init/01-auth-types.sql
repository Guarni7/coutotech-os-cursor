-- ==============================================================
-- Coutotech-OS - Auth Schema Bootstrap (MINIMAL)
-- ==============================================================
-- Only creates the schema and grants. GoTrue is the SOLE owner
-- of all internal auth objects (tables, types, indexes, etc.).
-- ==============================================================

-- Ensure auth schema exists (usually created by 00-roles.sql)
CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION supabase_auth_admin;

-- Grants so GoTrue can operate freely
GRANT USAGE ON SCHEMA auth TO supabase_auth_admin, postgres, supabase_admin, service_role, anon, authenticated;
GRANT ALL ON SCHEMA auth TO supabase_auth_admin, postgres, supabase_admin;

-- Default privileges so future objects created by supabase_auth_admin are accessible
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth
  GRANT ALL ON TABLES TO postgres, supabase_admin, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth
  GRANT ALL ON SEQUENCES TO postgres, supabase_admin, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth
  GRANT ALL ON ROUTINES TO postgres, supabase_admin, service_role;
