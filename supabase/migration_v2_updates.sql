-- ============================================================================
-- KRH — Migration v2: Centralized Over-The-Air (OTA) Auto-Update Hub
-- Safe, idempotent migration designed to run on top of supabase/schema.sql
-- Preserves all existing data, triggers, RPC functions, and RLS policies.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. EXTEND public.apps WITH OTA UPDATE & STOREFRONT METADATA COLUMNS
-- ============================================================================

ALTER TABLE public.apps
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS version_code integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS min_supported_version_code integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS force_update boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS short_description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS target_audience text NOT NULL DEFAULT '';

-- Backfill short_description from existing tagline when empty
UPDATE public.apps
SET short_description = left(trim(tagline), 300)
WHERE short_description = ''
  AND coalesce(trim(tagline), '') <> '';

-- Auto-backfill missing or non-URL-safe slugs on existing rows using
-- a sanitized lowercase ASCII slug + 6-char deterministic UUID suffix.
UPDATE public.apps
SET slug = COALESCE(
  NULLIF(
    trim(BOTH '-' FROM regexp_replace(lower(coalesce(nullif(trim(slug), ''), title)), '[^a-z0-9]+', '-', 'g')),
    ''
  ),
  'app'
) || '-' || substr(replace(id::text, '-', ''), 1, 6)
WHERE slug IS NULL
   OR trim(slug) = ''
   OR slug !~ '^[a-z0-9-]+$';

-- Enforce NOT NULL on slug now that every row is guaranteed populated
ALTER TABLE public.apps
  ALTER COLUMN slug SET NOT NULL;

-- Enforce strict URL-safe slug format & valid version_code constraints idempotently
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'apps_slug_format_check'
      AND conrelid = 'public.apps'::regclass
  ) THEN
    ALTER TABLE public.apps
      ADD CONSTRAINT apps_slug_format_check CHECK (slug ~ '^[a-z0-9-]+$');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'apps_version_code_positive_check'
      AND conrelid = 'public.apps'::regclass
  ) THEN
    ALTER TABLE public.apps
      ADD CONSTRAINT apps_version_code_positive_check CHECK (version_code >= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'apps_min_supported_version_code_positive_check'
      AND conrelid = 'public.apps'::regclass
  ) THEN
    ALTER TABLE public.apps
      ADD CONSTRAINT apps_min_supported_version_code_positive_check CHECK (min_supported_version_code >= 1);
  END IF;
END
$$;

-- Guarantee fast unique lookup by slug for OTA update-manifest endpoint
CREATE UNIQUE INDEX IF NOT EXISTS idx_apps_slug_unique ON public.apps (slug);

-- ============================================================================
-- 2. EXTEND public.app_versions WITH version_code & sha256
-- ============================================================================

ALTER TABLE public.app_versions
  ADD COLUMN IF NOT EXISTS version_code integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS sha256 text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'app_versions_version_code_positive_check'
      AND conrelid = 'public.app_versions'::regclass
  ) THEN
    ALTER TABLE public.app_versions
      ADD CONSTRAINT app_versions_version_code_positive_check CHECK (version_code >= 1);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_app_versions_app_version_code
  ON public.app_versions (app_id, version_code DESC, released_at DESC);

COMMIT;
