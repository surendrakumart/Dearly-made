-- Dearly Made: Gift lifecycle, 90-day expiry, Cloudinary cleanup tracking, and Row Level Security (RLS)

-- 1. Add lifecycle, expiry, and Cloudinary cleanup tracking columns
ALTER TABLE public.gifts
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'finalised')),
  ADD COLUMN IF NOT EXISTS finalised_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS media_public_ids TEXT[] DEFAULT '{}';

-- Backfill any existing already-published gifts so old links keep working for 90 days
UPDATE public.gifts
SET status = 'finalised',
    finalised_at = COALESCE(finalised_at, created_at, NOW()),
    expires_at = COALESCE(expires_at, COALESCE(created_at, NOW()) + INTERVAL '90 days')
WHERE slug IS NOT NULL AND status = 'draft';

-- 2. Enable Row Level Security
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;

-- Drop old permissive policies if they exist
DROP POLICY IF EXISTS "Public can read gifts" ON public.gifts;
DROP POLICY IF EXISTS "Public can read active finalised gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can read own gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can insert own gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can update own draft gifts" ON public.gifts;
DROP POLICY IF EXISTS "Owners can delete own gifts" ON public.gifts;

-- 3. Public visitors can ONLY read active finalised gifts (not drafts, not expired)
CREATE POLICY "Public can read active finalised gifts"
  ON public.gifts
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'finalised'
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- 4. Authenticated owners can read all of their own gifts (drafts, finalised, expired)
CREATE POLICY "Owners can read own gifts"
  ON public.gifts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Authenticated owners can insert their own draft gifts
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

-- 6. Authenticated owners can update their own gifts ONLY while still in draft status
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

-- 7. Authenticated owners can delete their own gifts
CREATE POLICY "Owners can delete own gifts"
  ON public.gifts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Helpful index for active link lookups & scheduled Cloudinary expiry cleanup
CREATE INDEX IF NOT EXISTS idx_gifts_status_expires_at
  ON public.gifts (status, expires_at);
