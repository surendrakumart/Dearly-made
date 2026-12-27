-- ============================================================================
-- Dearly Made — 001 Initial Security, Lifecycle, View Tracking & Abuse Reports
-- Idempotent migration safe to run on both fresh and existing Supabase schemas.
-- ============================================================================

-- 1. Ensure public.gifts exists with core, lifecycle, expiry, media, and view columns
CREATE TABLE IF NOT EXISTS public.gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Untitled Gift',
  recipient_name TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalised')),
  finalised_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  media_public_ids TEXT[] NOT NULL DEFAULT '{}',
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  first_opened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotently add columns if upgrading an existing public.gifts table
ALTER TABLE public.gifts
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS finalised_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS media_public_ids TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS first_opened_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Ensure status constraint is present on upgraded tables
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'gifts_status_check'
      AND conrelid = 'public.gifts'::regclass
  ) THEN
    ALTER TABLE public.gifts
      ADD CONSTRAINT gifts_status_check CHECK (status IN ('draft', 'finalised'));
  END IF;
END $$;

-- Backfill any legacy published rows so existing share links remain active for 90 days
UPDATE public.gifts
SET status = 'finalised',
    finalised_at = COALESCE(finalised_at, created_at, NOW()),
    expires_at = COALESCE(expires_at, COALESCE(created_at, NOW()) + INTERVAL '90 days')
WHERE slug IS NOT NULL
  AND status = 'draft'
  AND (payload->>'status' IN ('finalised', 'published'));

-- Helpful indexes for My Gifts queries and active-link / expiry lookups
CREATE INDEX IF NOT EXISTS idx_gifts_user_id_created_at
  ON public.gifts (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_gifts_status_expires_at
  ON public.gifts (status, expires_at);

-- ============================================================================
-- 2. Row Level Security (RLS) for public.gifts
-- ============================================================================
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read gifts" ON public.gifts;
DROP POLICY IF EXISTS "Public can read active finalised gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can read own gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can insert own gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can update own draft gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can delete own gifts" ON public.gifts;

-- Public visitors can ONLY read active, non-expired finalised gifts
CREATE POLICY "Public can read active finalised gifts"
  ON public.gifts
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'finalised'
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- Authenticated owners can read all of their own gifts (drafts, finalised, expired)
CREATE POLICY "Owners can read own gifts"
  ON public.gifts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Authenticated owners can insert gifts scoped strictly to their own user_id while in draft status
CREATE POLICY "Owners can insert own gifts"
  ON public.gifts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'draft'
    AND finalised_at IS NULL
    AND expires_at IS NULL
  );

-- Authenticated owners can update their own gifts ONLY while still in draft status
CREATE POLICY "Owners can update own draft gifts"
  ON public.gifts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'draft')
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'draft'
    AND finalised_at IS NULL
    AND expires_at IS NULL
  );

-- Authenticated owners can delete only their own gifts
CREATE POLICY "Owners can delete own gifts"
  ON public.gifts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 3. Recipient View Tracking RPC: public.increment_gift_view(gift_slug)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.increment_gift_view(gift_slug TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF gift_slug IS NULL OR LENGTH(TRIM(gift_slug)) = 0 THEN
    RETURN;
  END IF;

  UPDATE public.gifts
  SET view_count = COALESCE(view_count, 0) + 1,
      first_opened_at = COALESCE(first_opened_at, NOW())
  WHERE slug = TRIM(gift_slug)
    AND status = 'finalised'
    AND (expires_at IS NULL OR expires_at > NOW());
END;
$$;

REVOKE ALL ON FUNCTION public.increment_gift_view(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_gift_view(TEXT) TO anon, authenticated;

-- ============================================================================
-- 4. Abuse Reporting Table & Write-Only Public RLS: public.gift_reports
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gift_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_slug TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (
    reason IN ('Inappropriate content', 'Harassment', 'Spam', 'Other')
  ),
  details TEXT CHECK (details IS NULL OR CHAR_LENGTH(details) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gift_reports_slug_created_at
  ON public.gift_reports (gift_slug, created_at DESC);

ALTER TABLE public.gift_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit gift reports" ON public.gift_reports;

-- Public & signed-in recipients can insert abuse reports; reading/deleting stays restricted to service role/admins
CREATE POLICY "Anyone can submit gift reports"
  ON public.gift_reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    CHAR_LENGTH(TRIM(gift_slug)) > 0
    AND reason IN ('Inappropriate content', 'Harassment', 'Spam', 'Other')
  );
