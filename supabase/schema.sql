-- =====================================================================
-- AGRIHUB schema.sql  --  PART 1 of 4: MILESTONE M1 (Accounts)
-- Objects: profiles table, my_role(), is_admin(), handle_new_user(),
--          guard_profile_update(), prevent_profile_delete(),
--          RLS policies and table privileges for profiles.
-- =====================================================================
-- This script is safe to run again: tables use IF NOT EXISTS, functions use
-- CREATE OR REPLACE, and triggers and policies are dropped then recreated.
-- It never deletes data. (It does remove stray policies on profiles.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABLE: profiles  (one row per user, extends Supabase's auth.users)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id             uuid PRIMARY KEY
                 REFERENCES auth.users (id) ON DELETE RESTRICT,
  full_name      text NOT NULL
                 CONSTRAINT profiles_full_name_not_blank CHECK (btrim(full_name) <> ''),
  email          text NOT NULL UNIQUE,
  phone          text,
  address        text,
  role           text NOT NULL DEFAULT 'customer'
                 CONSTRAINT profiles_role_valid CHECK (role IN ('admin', 'farmer', 'customer')),
  farm_name      text,
  farm_location  text,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  -- BR-04: a farmer must have a farm name and a farm location
  CONSTRAINT profiles_farmer_needs_farm CHECK (
    role <> 'farmer'
    OR (    farm_name     IS NOT NULL AND btrim(farm_name)     <> ''
        AND farm_location IS NOT NULL AND btrim(farm_location) <> '')
  )
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------
-- 2. HELPER FUNCTIONS (Tier A #1 and #2)
--    SECURITY DEFINER so they can read profiles without RLS recursion.
--    search_path is fixed to '' so every name must be fully qualified.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.role
  FROM public.profiles AS p
  WHERE p.id = auth.uid()
    AND p.is_active
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.my_role() = 'admin', false)
$$;

REVOKE ALL ON FUNCTION public.my_role()  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_role()  TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ---------------------------------------------------------------------
-- 3. SIGNUP TRIGGER (Tier A #3)  BR-02, BR-04
--    Creates the profile when someone registers.
--    The browser's data is untrusted: only 'farmer' is accepted as a
--    requested role; anything else (including 'admin') becomes 'customer'.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_meta      jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_role      text  := CASE WHEN v_meta ->> 'role' = 'farmer' THEN 'farmer' ELSE 'customer' END;
  v_name      text  := COALESCE(NULLIF(btrim(v_meta ->> 'full_name'), ''),
                                split_part(NEW.email, '@', 1));
  v_farm_name text  := NULLIF(btrim(v_meta ->> 'farm_name'), '');
  v_farm_loc  text  := NULLIF(btrim(v_meta ->> 'farm_location'), '');
BEGIN
  IF v_role = 'farmer' AND (v_farm_name IS NULL OR v_farm_loc IS NULL) THEN
    RAISE EXCEPTION 'Farm name and farm location are required for farmer accounts.';
  END IF;

  INSERT INTO public.profiles
         (id, full_name, email, phone, role, farm_name, farm_location)
  VALUES (NEW.id,
          v_name,
          NEW.email,
          NULLIF(btrim(v_meta ->> 'phone'), ''),
          v_role,
          CASE WHEN v_role = 'farmer' THEN v_farm_name END,
          CASE WHEN v_role = 'farmer' THEN v_farm_loc  END);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------
-- 4. PROFILE UPDATE GUARD (Tier A #4)  BR-03, BR-30 (part)
--    Blocks role / is_active changes by non-admins, and stops an admin
--    from changing their own role or deactivating themselves.
--    NOTE: the "user has open orders" check (BR-30) needs the orders
--    table, so it is added in Milestone M3 with CREATE OR REPLACE.
--    When there is no logged-in app user (auth.uid() is NULL, e.g. you
--    in the SQL Editor), the change is allowed: that is how the first
--    admin is promoted.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN

    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only an administrator can change a role or account status.';
    END IF;

    IF OLD.id = v_uid AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Administrators cannot change their own role.';
    END IF;

    IF OLD.id = v_uid AND NEW.is_active = false THEN
      RAISE EXCEPTION 'Administrators cannot deactivate their own account.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profile_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_profile_update ON public.profiles;
CREATE TRIGGER guard_profile_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_update();

-- ---------------------------------------------------------------------
-- 5. NO PROFILE DELETION (Tier A #17)  BR-05
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_profile_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Profiles cannot be deleted. Deactivate the account instead.';
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_profile_delete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS prevent_profile_delete ON public.profiles;
CREATE TRIGGER prevent_profile_delete
  BEFORE DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_delete();

-- ---------------------------------------------------------------------
-- 6. TABLE PRIVILEGES (layer 2): start from nothing, grant only what is needed
-- ---------------------------------------------------------------------
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, address, farm_name, farm_location, role, is_active)
  ON public.profiles TO authenticated;
-- Not granted: INSERT, DELETE, and UPDATE on id / email / created_at / updated_at.

-- ---------------------------------------------------------------------
-- 7. RLS POLICIES (layer 1)
--    No user can read another user's profile row (V3-1).
-- ---------------------------------------------------------------------
-- Remove EVERY existing policy on profiles first (including any stray or
-- hand-made ones), so the four policies below are the only ones left.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT policyname FROM pg_policies
           WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.profiles', r.policyname);
  END LOOP;
END;
$$;

CREATE POLICY "Read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY "Admin reads all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) AND public.my_role() IS NOT NULL)
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Admin updates any profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Deliberately NO INSERT or DELETE policy: nobody can insert or delete
-- profiles directly. The signup trigger creates them; accounts are deactivated.