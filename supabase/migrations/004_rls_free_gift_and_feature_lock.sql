-- ============================================================================
-- Dearly Made — 004 Strict RLS, Atomic Free-Gift Ledger, Safe Public Projection
--               & Pending-Payment Feature Lock
-- Idempotent migration safe to run on Supabase PostgreSQL after 001, 002, 003.
-- Preserves all historical gifts, payments, and free-trial accounts cleanly.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- OPTIONAL READ-ONLY AUDIT QUERIES (uncomment & run manually before/after)
-- ----------------------------------------------------------------------------
-- -- A. Finalised gifts lacking any paid/free payment ledger record:
-- SELECT g.slug, g.user_id, g.status, g.finalised_at, g.expires_at, g.created_at
-- FROM public.gifts g
-- LEFT JOIN public.payments p
--   ON p.gift_id = g.slug AND p.payment_status = 'paid'
-- WHERE g.status = 'finalised' AND p.id IS NULL
-- ORDER BY g.created_at DESC;
--
-- -- B. Finalised gifts missing expires_at or published_at:
-- SELECT slug, user_id, status, finalised_at, published_at, expires_at
-- FROM public.gifts
-- WHERE status = 'finalised' AND (expires_at IS NULL OR published_at IS NULL);
--
-- -- C. Accounts with multiple finalised gifts vs paid transaction count:
-- SELECT g.user_id,
--        COUNT(*) FILTER (WHERE g.status = 'finalised') AS finalised_gifts,
--        COUNT(p.id) FILTER (WHERE p.payment_status = 'paid') AS paid_records
-- FROM public.gifts g
-- LEFT JOIN public.payments p ON p.user_id = g.user_id
-- GROUP BY g.user_id
-- HAVING COUNT(*) FILTER (WHERE g.status = 'finalised') > 1;
--
-- -- D. Active RLS policies across core tables:
-- SELECT tablename, policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN ('gifts', 'payments', 'profiles', 'free_gift_redemptions', 'gift_reports')
-- ORDER BY tablename, policyname;

-- ============================================================================
-- 1. Additive Lifecycle & Feature-Lock Columns on public.gifts
-- ============================================================================
ALTER TABLE public.gifts
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS purchased_features JSONB,
  ADD COLUMN IF NOT EXISTS active_payment_status TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.gifts'::regclass
      AND conname = 'gifts_active_payment_status_check'
  ) THEN
    ALTER TABLE public.gifts
      ADD CONSTRAINT gifts_active_payment_status_check
      CHECK (active_payment_status IN ('none', 'pending', 'paid', 'failed'));
  END IF;
END $$;

-- Preserve and backfill existing finalised gifts cleanly (never dropping finalised_at)
UPDATE public.gifts
SET
  published_at = COALESCE(published_at, finalised_at, created_at, NOW()),
  finalised_at = COALESCE(finalised_at, created_at, NOW()),
  expires_at = COALESCE(expires_at, COALESCE(finalised_at, created_at, NOW()) + INTERVAL '90 days'),
  active_payment_status = CASE
    WHEN active_payment_status = 'none' THEN 'paid'
    ELSE active_payment_status
  END,
  locked_at = COALESCE(locked_at, finalised_at, created_at, NOW())
WHERE status = 'finalised';

-- ============================================================================
-- 2. Extend public.payments for Free-Gift ₹0 Audit Rows & Feature Snapshots
-- ============================================================================
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS purchased_features JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS purchased_features_hash TEXT;

-- Allow amount_paise >= 0 (replaces legacy CHECK (amount_paise > 0) from 002)
DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.payments'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ~* '\bamount_paise\b'
  LOOP
    EXECUTE format('ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_amount_paise_non_negative_check
  CHECK (amount_paise >= 0);

-- ============================================================================
-- 3. Permanent Free First Gift Redemption Ledger (One-Time Per Verified User)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.free_gift_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  gift_slug TEXT NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_free_gift_redemptions_user_id
  ON public.free_gift_redemptions (user_id);

ALTER TABLE public.free_gift_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own free gift redemption" ON public.free_gift_redemptions;
CREATE POLICY "Users can read own free gift redemption"
  ON public.free_gift_redemptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Backfill existing accounts that already consumed their free gift
INSERT INTO public.free_gift_redemptions (user_id, gift_slug, redeemed_at)
SELECT
  p.id,
  COALESCE(
    (
      SELECT g.slug
      FROM public.gifts g
      WHERE g.user_id = p.id
        AND g.status = 'finalised'
      ORDER BY g.finalised_at ASC NULLS LAST, g.created_at ASC
      LIMIT 1
    ),
    'legacy_free_trial'
  ),
  COALESCE(p.updated_at, p.created_at, NOW())
FROM public.profiles p
WHERE p.free_gift_used = true
ON CONFLICT (user_id) DO NOTHING;

-- Restrict client mutations on profiles, payments, and free_gift_redemptions
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.payments FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.free_gift_redemptions FROM anon, authenticated;

-- ============================================================================
-- 4. Atomic Free First Gift Claim RPC (Server-Only / service_role)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_free_first_gift(
  p_user_id UUID,
  p_gift_slug TEXT,
  p_features JSONB,
  p_feature_count INTEGER,
  p_finalised_at TIMESTAMPTZ,
  p_expires_at TIMESTAMPTZ,
  p_gift_title TEXT DEFAULT NULL,
  p_buyer_email TEXT DEFAULT NULL,
  p_buyer_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_gift public.gifts%ROWTYPE;
  v_updated public.gifts%ROWTYPE;
  v_free_txn TEXT;
BEGIN
  IF p_user_id IS NULL OR p_gift_slug IS NULL OR LENGTH(TRIM(p_gift_slug)) = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_INPUT',
      'reason', 'Missing user or gift identifier.'
    );
  END IF;

  IF p_feature_count IS NULL OR p_feature_count < 1 OR p_feature_count > 5 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_FEATURE_COUNT',
      'reason', 'Keepsakes must include between 1 and 5 features.'
    );
  END IF;

  IF p_features IS NULL OR jsonb_typeof(p_features) <> 'array' OR jsonb_array_length(p_features) <> p_feature_count THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_FEATURES',
      'reason', 'Invalid keepsake features snapshot.'
    );
  END IF;

  -- Lock the target gift row before consuming the user's 1-time free trial
  SELECT *
  INTO v_gift
  FROM public.gifts
  WHERE slug = TRIM(p_gift_slug)
    AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'GIFT_NOT_FOUND',
      'reason', 'Gift draft not found for this account.'
    );
  END IF;

  IF v_gift.status = 'finalised' OR v_gift.active_payment_status = 'paid' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'ALREADY_FINALISED',
      'reason', 'This keepsake has already been finalised.'
    );
  END IF;

  -- Ensure profile exists and lock it; reject if already used
  INSERT INTO public.profiles (id, free_gift_used)
  VALUES (p_user_id, false)
  ON CONFLICT (id) DO NOTHING;

  -- Atomic one-time insert guarded by UNIQUE(user_id)
  BEGIN
    INSERT INTO public.free_gift_redemptions (user_id, gift_slug, redeemed_at)
    VALUES (p_user_id, v_gift.slug, NOW());
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'FREE_GIFT_ALREADY_CLAIMED',
      'reason', 'Your free 1st gift has already been used on this account.'
    );
  END;

  UPDATE public.profiles
  SET free_gift_used = true,
      updated_at = NOW()
  WHERE id = p_user_id;

  v_free_txn := 'FREE_' || UPPER(LEFT(REPLACE(gen_random_uuid()::TEXT, '-', ''), 18));

  INSERT INTO public.payments (
    user_id,
    gift_id,
    gift_title,
    feature_count,
    purchased_features,
    amount_paise,
    payment_amount,
    currency,
    txnid,
    payment_provider,
    payment_status,
    status,
    receipt_email_sent,
    payment_metadata,
    paid_at
  ) VALUES (
    p_user_id,
    v_gift.slug,
    COALESCE(NULLIF(TRIM(p_gift_title), ''), NULLIF(TRIM(v_gift.title), ''), 'Dearly Made Keepsake'),
    p_feature_count,
    p_features,
    0,
    0.00,
    'INR',
    v_free_txn,
    'free_first_gift',
    'paid',
    'paid',
    false,
    jsonb_build_object(
      'source', 'claim_free_first_gift',
      'buyer_email', NULLIF(TRIM(COALESCE(p_buyer_email, '')), ''),
      'buyer_name', NULLIF(TRIM(COALESCE(p_buyer_name, '')), ''),
      'purchased_features', p_features
    ),
    p_finalised_at
  );

  UPDATE public.gifts
  SET
    status = 'finalised',
    finalised_at = p_finalised_at,
    published_at = p_finalised_at,
    expires_at = p_expires_at,
    purchased_features = p_features,
    active_payment_status = 'paid',
    locked_at = COALESCE(locked_at, p_finalised_at),
    updated_at = NOW()
  WHERE id = v_gift.id
    AND status = 'draft'
  RETURNING *
  INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to transition draft gift to finalised state.';
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'code', 'CLAIMED',
    'gift', jsonb_build_object(
      'slug', v_updated.slug,
      'status', v_updated.status,
      'finalised_at', v_updated.finalised_at,
      'published_at', v_updated.published_at,
      'expires_at', v_updated.expires_at,
      'purchased_features', v_updated.purchased_features
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_free_first_gift(
  UUID, TEXT, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_free_first_gift(
  UUID, TEXT, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT
) TO service_role;

-- ============================================================================
-- 5. Safe Public Gift Projection (Strict No-PII Anonymous Recipient Reads)
-- ============================================================================
DROP POLICY IF EXISTS "Public can read gifts" ON public.gifts;
DROP POLICY IF EXISTS "Public can read active finalised gifts" ON public.gifts;

-- Keep owner-only SELECT on raw public.gifts; anonymous & non-owner visitors
-- read exclusively via public_gifts VIEW or get_public_gift_by_slug RPC.
DROP POLICY IF EXISTS "Owners can read own gifts" ON public.gifts;
CREATE POLICY "Owners can read own gifts"
  ON public.gifts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE VIEW public.public_gifts AS
SELECT
  slug,
  title,
  recipient_name,
  payload,
  status,
  finalised_at,
  published_at,
  expires_at,
  view_count,
  first_opened_at,
  updated_at
FROM public.gifts
WHERE status = 'finalised'
  AND (expires_at IS NULL OR expires_at > NOW());

REVOKE ALL ON public.public_gifts FROM PUBLIC;
GRANT SELECT ON public.public_gifts TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_public_gift_by_slug(gift_slug TEXT)
RETURNS TABLE (
  slug TEXT,
  title TEXT,
  recipient_name TEXT,
  payload JSONB,
  status TEXT,
  finalised_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  view_count INTEGER,
  first_opened_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    g.slug,
    g.title,
    g.recipient_name,
    g.payload,
    g.status,
    g.finalised_at,
    g.published_at,
    g.expires_at,
    g.view_count,
    g.first_opened_at,
    g.updated_at
  FROM public.gifts g
  WHERE g.slug = TRIM(gift_slug)
    AND g.status = 'finalised'
    AND (g.expires_at IS NULL OR g.expires_at > NOW())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_gift_by_slug(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_gift_by_slug(TEXT) TO anon, authenticated;

-- ============================================================================
-- 6. Strict Draft-Only Client Mutation RLS + Invariant Trigger on public.gifts
-- ============================================================================
DROP POLICY IF EXISTS "Owners can insert own gifts" ON public.gifts;
CREATE POLICY "Owners can insert own gifts"
  ON public.gifts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'draft'
    AND finalised_at IS NULL
    AND published_at IS NULL
    AND expires_at IS NULL
    AND active_payment_status = 'none'
    AND purchased_features IS NULL
    AND locked_at IS NULL
  );

DROP POLICY IF EXISTS "Owners can update own draft gifts" ON public.gifts;
CREATE POLICY "Owners can update own draft gifts"
  ON public.gifts
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND status = 'draft'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'draft'
    AND finalised_at IS NULL
    AND published_at IS NULL
    AND expires_at IS NULL
  );

DROP POLICY IF EXISTS "Owners can delete own gifts" ON public.gifts;
CREATE POLICY "Owners can delete own gifts"
  ON public.gifts
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND active_payment_status <> 'pending'
  );

CREATE OR REPLACE FUNCTION public.enforce_gift_security_invariants()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := COALESCE(NULLIF(current_setting('role', true), ''), auth.role());

  -- Trusted server routes (service_role) perform publishing, payment locking,
  -- and view counting cleanly without trigger obstruction.
  IF v_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot reassign gift ownership.';
  END IF;

  IF OLD.status <> 'draft' OR NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Only trusted server verification can finalise a keepsake.';
  END IF;

  IF NEW.finalised_at IS DISTINCT FROM OLD.finalised_at
     OR NEW.published_at IS DISTINCT FROM OLD.published_at
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at
     OR NEW.active_payment_status IS DISTINCT FROM OLD.active_payment_status
     OR NEW.purchased_features IS DISTINCT FROM OLD.purchased_features
     OR NEW.locked_at IS DISTINCT FROM OLD.locked_at
     OR NEW.view_count IS DISTINCT FROM OLD.view_count
     OR NEW.first_opened_at IS DISTINCT FROM OLD.first_opened_at THEN
    RAISE EXCEPTION 'Payment, publishing, and view-tracking columns are server-managed.';
  END IF;

  IF OLD.active_payment_status IN ('pending', 'paid')
     AND (NEW.payload->'chapters') IS DISTINCT FROM (OLD.payload->'chapters') THEN
    RAISE EXCEPTION 'Keepsake features are locked while checkout is pending or completed.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_gift_security_invariants ON public.gifts;
CREATE TRIGGER trg_enforce_gift_security_invariants
  BEFORE UPDATE ON public.gifts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_gift_security_invariants();
