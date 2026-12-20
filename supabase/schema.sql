-- ============================================================================
-- KRH — Apps & Games Distribution Platform
-- Complete, Idempotent Production Schema & Maximum Security Hardening
-- Target: Supabase PostgreSQL (Database + Auth + Storage + Realtime)
-- ============================================================================

BEGIN;

-- Required extension for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES & CONSTRAINTS
-- ============================================================================

-- 1.1 User Profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  username text NOT NULL CHECK (char_length(trim(username)) BETWEEN 2 AND 50),
  avatar_url text CHECK (avatar_url IS NULL OR avatar_url = '' OR avatar_url LIKE 'https://%'),
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_banned boolean NOT NULL DEFAULT false,
  last_login timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Apps & Games Catalog
CREATE TABLE IF NOT EXISTS public.apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
  slug text UNIQUE,
  tagline text NOT NULL DEFAULT '' CHECK (char_length(tagline) <= 220),
  description text NOT NULL CHECK (char_length(trim(description)) >= 10),
  category text NOT NULL CHECK (category IN ('Games', 'Apps', 'Tools')),
  file_format text NOT NULL CHECK (file_format IN ('apk', 'exe', 'msi')),
  hosting_mode text NOT NULL DEFAULT 'storage' CHECK (hosting_mode IN ('storage', 'external')),
  download_url text NOT NULL CHECK (download_url LIKE 'https://%'),
  storage_file_path text,
  file_size text NOT NULL CHECK (char_length(trim(file_size)) BETWEEN 1 AND 40),
  file_size_bytes bigint NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0),
  version text NOT NULL CHECK (char_length(trim(version)) BETWEEN 1 AND 40),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-fA-F0-9]{64}$'),
  icon_url text NOT NULL CHECK (icon_url LIKE 'https://%'),
  icon_storage_path text,
  cover_url text NOT NULL CHECK (cover_url LIKE 'https://%'),
  cover_storage_path text,
  screenshots text[] NOT NULL DEFAULT '{}',
  screenshot_storage_paths text[] NOT NULL DEFAULT '{}',
  developer text NOT NULL DEFAULT 'KRH Studio' CHECK (char_length(developer) <= 100),
  req_os text NOT NULL DEFAULT 'Android 10+ / Windows 10 (64-bit)' CHECK (char_length(req_os) <= 120),
  req_ram text NOT NULL DEFAULT '4 GB RAM' CHECK (char_length(req_ram) <= 80),
  req_storage text NOT NULL DEFAULT '500 MB' CHECK (char_length(req_storage) <= 80),
  is_featured boolean NOT NULL DEFAULT false,
  is_verified boolean NOT NULL DEFAULT true,
  downloads bigint NOT NULL DEFAULT 0 CHECK (downloads >= 0),
  rating_avg numeric(3, 2) NOT NULL DEFAULT 0.00 CHECK (rating_avg >= 0 AND rating_avg <= 5),
  rating_count integer NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  release_date timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.3 App Version History / Changelog
CREATE TABLE IF NOT EXISTS public.app_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  version text NOT NULL CHECK (char_length(trim(version)) BETWEEN 1 AND 40),
  changelog text NOT NULL CHECK (char_length(trim(changelog)) BETWEEN 3 AND 2500),
  file_size text,
  sha256 text CHECK (sha256 IS NULL OR sha256 = '' OR sha256 ~ '^[a-fA-F0-9]{64}$'),
  released_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.4 User Ratings & Reviews (1 review per user per app)
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT 'KRH Member',
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(trim(comment)) BETWEEN 3 AND 1200),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reviews_one_per_user_per_app UNIQUE (app_id, user_id)
);

-- 1.5 User Favorites / Bookmarks
CREATE TABLE IF NOT EXISTS public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  app_id uuid NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT favorites_unique_user_app UNIQUE (user_id, app_id)
);

-- 1.6 Login Security Audit Trail
CREATE TABLE IF NOT EXISTS public.login_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  user_agent text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.7 Bug & Broken Link Reports
CREATE TABLE IF NOT EXISTS public.bug_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reporter_email text NOT NULL,
  reason text NOT NULL CHECK (reason IN ('broken_link', 'corrupted_file', 'wrong_version', 'security_concern', 'other')),
  details text NOT NULL CHECK (char_length(trim(details)) BETWEEN 5 AND 1500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- 1.8 Global Site Appearance & Configuration (Singleton Row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_layout text NOT NULL DEFAULT 'grid' CHECK (active_layout IN ('grid', 'bento', 'compact', 'showcase')),
  active_theme text NOT NULL DEFAULT 'cyber-emerald' CHECK (
    active_theme IN (
      'cyber-emerald',
      'royal-violet',
      'crimson-forge',
      'ocean-frost',
      'midnight-gold',
      'clean-slate'
    )
  ),
  site_tagline_ar text NOT NULL DEFAULT 'منصتك الموثوقة لتحميل التطبيقات والألعاب والأدوات المفحوصة أمنياً ببصمة SHA-256',
  site_tagline_en text NOT NULL DEFAULT 'Your trusted platform for SHA-256 security-verified Apps, Games & Tools',
  announcement_text_ar text NOT NULL DEFAULT 'مرحباً بكم في منصة KRH الرسمية — جميع الإصدارات مفحوصة وموثقة ببصمة SHA-256 الأمنية!',
  announcement_text_en text NOT NULL DEFAULT 'Welcome to KRH Official Platform — Every release is verified with cryptographic SHA-256 checksums!',
  announcement_enabled boolean NOT NULL DEFAULT true,
  maintenance_mode boolean NOT NULL DEFAULT false,
  maintenance_message_ar text NOT NULL DEFAULT 'نقوم حالياً بإجراء صيانة دورية وتحديث الخوادم. سنعود للعمل قريباً جداً!',
  maintenance_message_en text NOT NULL DEFAULT 'We are performing scheduled maintenance and upgrading our servers. We will be right back!',
  social_youtube text NOT NULL DEFAULT '' CHECK (social_youtube = '' OR social_youtube LIKE 'https://%'),
  social_discord text NOT NULL DEFAULT '' CHECK (social_discord = '' OR social_discord LIKE 'https://%'),
  social_telegram text NOT NULL DEFAULT '' CHECK (social_telegram = '' OR social_telegram LIKE 'https://%'),
  social_x text NOT NULL DEFAULT '' CHECK (social_x = '' OR social_x LIKE 'https://%'),
  social_github text NOT NULL DEFAULT '' CHECK (social_github = '' OR social_github LIKE 'https://%'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Seed default singleton settings row idempotently
INSERT INTO public.site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. PERFORMANCE & RLS INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (lower(email));
CREATE INDEX IF NOT EXISTS idx_apps_category ON public.apps (category);
CREATE INDEX IF NOT EXISTS idx_apps_file_format ON public.apps (file_format);
CREATE INDEX IF NOT EXISTS idx_apps_featured ON public.apps (is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_apps_downloads_desc ON public.apps (downloads DESC);
CREATE INDEX IF NOT EXISTS idx_apps_rating_desc ON public.apps (rating_avg DESC);
CREATE INDEX IF NOT EXISTS idx_apps_created_desc ON public.apps (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_versions_app_id ON public.app_versions (app_id, released_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_app_id ON public.reviews (app_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews (user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON public.favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_app_id ON public.favorites (app_id);
CREATE INDEX IF NOT EXISTS idx_login_logs_created_desc ON public.login_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_logs_user_id ON public.login_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_bug_reports_status_created ON public.bug_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bug_reports_user_id ON public.bug_reports (user_id);
CREATE INDEX IF NOT EXISTS idx_bug_reports_app_id ON public.bug_reports (app_id);

-- ============================================================================
-- 3. SECURITY HELPER FUNCTIONS (SECURITY DEFINER + FIXED SEARCH_PATH)
-- ============================================================================

-- 3.1 Verify if current authenticated caller is a non-banned Administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
      AND is_banned = false
  );
$$;

-- 3.2 Verify if current authenticated caller is an active (non-banned) user
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND is_banned = false
  );
$$;

-- ============================================================================
-- 4. TRIGGERS: TIMESTAMPS, AUTH SYNC, ANTI-ESCALATION & RATING AGGREGATION
-- ============================================================================

-- 4.1 Automatic updated_at timestamp trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_apps_updated_at ON public.apps;
CREATE TRIGGER trg_apps_updated_at
  BEFORE UPDATE ON public.apps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4.2 Auto-provision profile row upon Supabase Auth signup (never trusts client role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_username text;
  v_clean_username text;
BEGIN
  v_raw_username := coalesce(
    nullif(trim(NEW.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(NEW.email, 'user'), '@', 1)
  );
  v_clean_username := left(regexp_replace(v_raw_username, '[<>''"`]', '', 'g'), 50);
  IF char_length(trim(v_clean_username)) < 2 THEN
    v_clean_username := 'member_' || substr(NEW.id::text, 1, 8);
  END IF;

  INSERT INTO public.profiles (id, email, username, role, is_banned)
  VALUES (
    NEW.id,
    coalesce(NEW.email, ''),
    trim(v_clean_username),
    'user',
    false
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4.3 Anti-Privilege Escalation Trigger on public.profiles
-- Blocks any non-admin client from modifying role, is_banned, email, or id.
-- Runs as SECURITY INVOKER so current_user reflects the real caller role:
-- API clients run as 'anon'/'authenticated'; SQL Editor maintenance runs as 'postgres'.
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_is_privileged_db_role boolean;
BEGIN
  v_is_privileged_db_role := current_user NOT IN ('anon', 'authenticated');

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Modifying profile primary key is forbidden.'
      USING ERRCODE = '42501';
  END IF;

  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_banned IS DISTINCT FROM OLD.is_banned) THEN
    IF NOT (v_is_privileged_db_role OR public.is_admin()) THEN
      RAISE EXCEPTION 'Privilege escalation blocked: only administrators can change role or ban status.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.email IS DISTINCT FROM OLD.email THEN
    IF NOT (v_is_privileged_db_role OR public.is_admin()) THEN
      RAISE EXCEPTION 'Modifying profile email directly is forbidden.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 4.4 Enforce authentic author_name on reviews & auto-compute rating_avg / rating_count
CREATE OR REPLACE FUNCTION public.populate_review_author()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
BEGIN
  SELECT username INTO v_username
  FROM public.profiles
  WHERE id = NEW.user_id;

  NEW.author_name := coalesce(nullif(trim(v_username), ''), 'KRH Member');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_populate_review_author ON public.reviews;
CREATE TRIGGER trg_populate_review_author
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.populate_review_author();

CREATE OR REPLACE FUNCTION public.sync_app_rating_stats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_app_id uuid;
BEGIN
  v_target_app_id := coalesce(NEW.app_id, OLD.app_id);

  UPDATE public.apps
  SET
    rating_avg = coalesce((
      SELECT round(avg(rating)::numeric, 2)
      FROM public.reviews
      WHERE app_id = v_target_app_id
    ), 0.00),
    rating_count = (
      SELECT count(*)::integer
      FROM public.reviews
      WHERE app_id = v_target_app_id
    )
  WHERE id = v_target_app_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_app_rating_stats ON public.reviews;
CREATE TRIGGER trg_sync_app_rating_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.sync_app_rating_stats();

-- 4.5 Enforce authentic reporter_email on bug_reports
CREATE OR REPLACE FUNCTION public.populate_bug_report_meta()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT email INTO v_email
    FROM public.profiles
    WHERE id = NEW.user_id;

    NEW.reporter_email := coalesce(nullif(trim(v_email), ''), 'unknown@user');
    NEW.status := 'open';
    NEW.resolved_at := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'resolved' AND OLD.status <> 'resolved' THEN
      NEW.resolved_at := now();
    ELSIF NEW.status = 'open' THEN
      NEW.resolved_at := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_populate_bug_report_meta ON public.bug_reports;
CREATE TRIGGER trg_populate_bug_report_meta
  BEFORE INSERT OR UPDATE ON public.bug_reports
  FOR EACH ROW EXECUTE FUNCTION public.populate_bug_report_meta();

-- ============================================================================
-- 5. SAFE ATOMIC RPC FUNCTIONS (SECURITY DEFINER + FIXED SEARCH_PATH)
-- ============================================================================

-- 5.1 Atomically increment app download count without granting table UPDATE to public
CREATE OR REPLACE FUNCTION public.increment_download(p_app_id uuid)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_count bigint;
BEGIN
  IF p_app_id IS NULL THEN
    RAISE EXCEPTION 'Application ID is required.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.apps
  SET downloads = downloads + 1
  WHERE id = p_app_id
  RETURNING downloads INTO v_new_count;

  RETURN coalesce(v_new_count, 0);
END;
$$;

-- 5.2 Record authenticated login event (truncates User-Agent to 250 chars) & update last_login
CREATE OR REPLACE FUNCTION public.record_user_login(p_user_agent text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid;
  v_email text;
  v_safe_ua text;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to record login.' USING ERRCODE = '42501';
  END IF;

  SELECT email INTO v_email
  FROM public.profiles
  WHERE id = v_uid;

  IF v_email IS NULL THEN
    RETURN;
  END IF;

  v_safe_ua := left(regexp_replace(coalesce(trim(p_user_agent), 'Unknown Agent'), '[\r\n\t]+', ' ', 'g'), 250);
  IF v_safe_ua = '' THEN
    v_safe_ua := 'Unknown Agent';
  END IF;

  INSERT INTO public.login_logs (user_id, user_email, user_agent)
  VALUES (v_uid, v_email, v_safe_ua);

  UPDATE public.profiles
  SET last_login = now()
  WHERE id = v_uid;
END;
$$;

-- Least-privilege execution grants on functions
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_active_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.increment_download(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_download(uuid) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.record_user_login(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_user_login(text) TO authenticated, service_role;

-- Internal trigger functions are never callable as API RPC endpoints
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.populate_review_author() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_app_rating_stats() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.populate_bug_report_meta() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) ON EVERY TABLE + EXPLICIT LEAST-PRIVILEGE GRANTS
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bug_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Least-privilege table permissions (RLS still enforces row-level rules)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON public.profiles FROM anon, authenticated;
REVOKE ALL ON public.apps FROM anon, authenticated;
REVOKE ALL ON public.app_versions FROM anon, authenticated;
REVOKE ALL ON public.reviews FROM anon, authenticated;
REVOKE ALL ON public.favorites FROM anon, authenticated;
REVOKE ALL ON public.login_logs FROM anon, authenticated;
REVOKE ALL ON public.bug_reports FROM anon, authenticated;
REVOKE ALL ON public.site_settings FROM anon, authenticated;

-- Public read-only tables
GRANT SELECT ON public.apps TO anon, authenticated;
GRANT SELECT ON public.app_versions TO anon, authenticated;
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT SELECT ON public.site_settings TO anon, authenticated;

-- Authenticated operations (strictly filtered by RLS policies below)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.apps TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.app_versions TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT SELECT ON public.login_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bug_reports TO authenticated;
GRANT INSERT, UPDATE ON public.site_settings TO authenticated;

-- ----------------------------------------------------------------------------
-- 6.1 Policies: public.profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR (SELECT public.is_admin())
  );

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id AND is_banned = false)
  WITH CHECK ((SELECT auth.uid()) = id AND is_banned = false);

DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- ----------------------------------------------------------------------------
-- 6.2 Policies: public.apps
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "apps_select_public" ON public.apps;
CREATE POLICY "apps_select_public"
  ON public.apps
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "apps_insert_admin" ON public.apps;
CREATE POLICY "apps_insert_admin"
  ON public.apps
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "apps_update_admin" ON public.apps;
CREATE POLICY "apps_update_admin"
  ON public.apps
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "apps_delete_admin" ON public.apps;
CREATE POLICY "apps_delete_admin"
  ON public.apps
  FOR DELETE
  TO authenticated
  USING ((SELECT public.is_admin()));

-- ----------------------------------------------------------------------------
-- 6.3 Policies: public.app_versions
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "app_versions_select_public" ON public.app_versions;
CREATE POLICY "app_versions_select_public"
  ON public.app_versions
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "app_versions_insert_admin" ON public.app_versions;
CREATE POLICY "app_versions_insert_admin"
  ON public.app_versions
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "app_versions_update_admin" ON public.app_versions;
CREATE POLICY "app_versions_update_admin"
  ON public.app_versions
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "app_versions_delete_admin" ON public.app_versions;
CREATE POLICY "app_versions_delete_admin"
  ON public.app_versions
  FOR DELETE
  TO authenticated
  USING ((SELECT public.is_admin()));

-- ----------------------------------------------------------------------------
-- 6.4 Policies: public.reviews
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reviews_select_public" ON public.reviews;
CREATE POLICY "reviews_select_public"
  ON public.reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "reviews_insert_own_active" ON public.reviews;
CREATE POLICY "reviews_insert_own_active"
  ON public.reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
  );

DROP POLICY IF EXISTS "reviews_update_own_active" ON public.reviews;
CREATE POLICY "reviews_update_own_active"
  ON public.reviews
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
  );

DROP POLICY IF EXISTS "reviews_delete_own_or_admin" ON public.reviews;
CREATE POLICY "reviews_delete_own_or_admin"
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id AND (SELECT public.is_active_user()))
    OR (SELECT public.is_admin())
  );

-- ----------------------------------------------------------------------------
-- 6.5 Policies: public.favorites
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "favorites_select_own_active" ON public.favorites;
CREATE POLICY "favorites_select_own_active"
  ON public.favorites
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
  );

DROP POLICY IF EXISTS "favorites_insert_own_active" ON public.favorites;
CREATE POLICY "favorites_insert_own_active"
  ON public.favorites
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
  );

DROP POLICY IF EXISTS "favorites_delete_own_active" ON public.favorites;
CREATE POLICY "favorites_delete_own_active"
  ON public.favorites
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
  );

-- ----------------------------------------------------------------------------
-- 6.6 Policies: public.login_logs (Admin read-only; inserts strictly via RPC)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "login_logs_select_admin" ON public.login_logs;
CREATE POLICY "login_logs_select_admin"
  ON public.login_logs
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

-- ----------------------------------------------------------------------------
-- 6.7 Policies: public.bug_reports
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "bug_reports_insert_active_user" ON public.bug_reports;
CREATE POLICY "bug_reports_insert_active_user"
  ON public.bug_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT public.is_active_user())
    AND status = 'open'
  );

DROP POLICY IF EXISTS "bug_reports_select_admin" ON public.bug_reports;
CREATE POLICY "bug_reports_select_admin"
  ON public.bug_reports
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "bug_reports_update_admin" ON public.bug_reports;
CREATE POLICY "bug_reports_update_admin"
  ON public.bug_reports
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "bug_reports_delete_admin" ON public.bug_reports;
CREATE POLICY "bug_reports_delete_admin"
  ON public.bug_reports
  FOR DELETE
  TO authenticated
  USING ((SELECT public.is_admin()));

-- ----------------------------------------------------------------------------
-- 6.8 Policies: public.site_settings
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "site_settings_select_public" ON public.site_settings;
CREATE POLICY "site_settings_select_public"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "site_settings_insert_admin" ON public.site_settings;
CREATE POLICY "site_settings_insert_admin"
  ON public.site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT public.is_admin()) AND id = 1);

DROP POLICY IF EXISTS "site_settings_update_admin" ON public.site_settings;
CREATE POLICY "site_settings_update_admin"
  ON public.site_settings
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_admin()) AND id = 1)
  WITH CHECK ((SELECT public.is_admin()) AND id = 1);

-- ============================================================================
-- 7. STORAGE BUCKETS & STRICT EXTENSION-ENFORCED STORAGE POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('krh-files', 'krh-files', true),
  ('krh-media', 'krh-media', true)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public;

-- Media bucket: server-side MIME allow-list + 8 MB cap (defense-in-depth beyond extension checks)
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'],
    file_size_limit = 8388608
WHERE id = 'krh-media';

-- NOTE: Public buckets serve files via public URLs without any SELECT policy.
-- SELECT on storage.objects is restricted to admins so visitors cannot enumerate/list bucket contents
-- (admins need SELECT for the Storage API remove() call).

-- 7.1 Bucket: krh-files (Public URL Read; Admin SELECT/INSERT/UPDATE/DELETE strictly apk, exe, msi)
DROP POLICY IF EXISTS "krh_files_public_read" ON storage.objects;
DROP POLICY IF EXISTS "krh_files_admin_select" ON storage.objects;
CREATE POLICY "krh_files_admin_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'krh-files' AND (SELECT public.is_admin()));

DROP POLICY IF EXISTS "krh_files_admin_insert" ON storage.objects;
CREATE POLICY "krh_files_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'krh-files'
    AND (SELECT public.is_admin())
    AND name NOT LIKE '%..%'
    AND lower(storage.extension(name)) IN ('apk', 'exe', 'msi')
  );

DROP POLICY IF EXISTS "krh_files_admin_update" ON storage.objects;
CREATE POLICY "krh_files_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'krh-files'
    AND (SELECT public.is_admin())
    AND lower(storage.extension(name)) IN ('apk', 'exe', 'msi')
  )
  WITH CHECK (
    bucket_id = 'krh-files'
    AND (SELECT public.is_admin())
    AND name NOT LIKE '%..%'
    AND lower(storage.extension(name)) IN ('apk', 'exe', 'msi')
  );

DROP POLICY IF EXISTS "krh_files_admin_delete" ON storage.objects;
CREATE POLICY "krh_files_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'krh-files'
    AND (SELECT public.is_admin())
    AND lower(storage.extension(name)) IN ('apk', 'exe', 'msi')
  );

-- 7.2 Bucket: krh-media (Public URL Read; Admin SELECT/INSERT/UPDATE/DELETE strictly png, jpg, jpeg, webp)
DROP POLICY IF EXISTS "krh_media_public_read" ON storage.objects;
DROP POLICY IF EXISTS "krh_media_admin_select" ON storage.objects;
CREATE POLICY "krh_media_admin_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'krh-media' AND (SELECT public.is_admin()));

DROP POLICY IF EXISTS "krh_media_admin_insert" ON storage.objects;
CREATE POLICY "krh_media_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'krh-media'
    AND (SELECT public.is_admin())
    AND name NOT LIKE '%..%'
    AND lower(storage.extension(name)) IN ('png', 'jpg', 'jpeg', 'webp')
  );

DROP POLICY IF EXISTS "krh_media_admin_update" ON storage.objects;
CREATE POLICY "krh_media_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'krh-media'
    AND (SELECT public.is_admin())
    AND lower(storage.extension(name)) IN ('png', 'jpg', 'jpeg', 'webp')
  )
  WITH CHECK (
    bucket_id = 'krh-media'
    AND (SELECT public.is_admin())
    AND name NOT LIKE '%..%'
    AND lower(storage.extension(name)) IN ('png', 'jpg', 'jpeg', 'webp')
  );

DROP POLICY IF EXISTS "krh_media_admin_delete" ON storage.objects;
CREATE POLICY "krh_media_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'krh-media'
    AND (SELECT public.is_admin())
    AND lower(storage.extension(name)) IN ('png', 'jpg', 'jpeg', 'webp')
  );

-- ============================================================================
-- 8. REALTIME PUBLICATION FOR INSTANT SITE APPEARANCE UPDATES
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'site_settings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;
  END IF;
END
$$;

COMMIT;
