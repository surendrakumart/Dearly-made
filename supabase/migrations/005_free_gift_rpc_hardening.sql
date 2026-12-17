-- ============================================================================
-- Dearly Made — 005 Hardened Free First-Gift Redemption Table & Atomic RPC
-- Idempotent migration safe to run after 004_rls_free_gift_and_feature_lock.sql.
-- - Adds gift_id UUID NULL REFERENCES public.gifts(id) ON DELETE SET NULL
-- - Preserves user_id uniqueness even if a user deletes their first gift
-- - Replaces claim_free_first_gift with SET search_path = '' & p_gift_id UUID
-- ============================================================================

-- 1. Harden public.free_gift_redemptions so deleting a gift preserves redemption history
ALTER TABLE public.free_gift_redemptions
  ADD COLUMN IF NOT EXISTS gift_id UUID NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'free_gift_redemptions'
      AND column_name = 'gift_slug'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.free_gift_redemptions
      ALTER COLUMN gift_slug DROP NOT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.free_gift_redemptions'::regclass
      AND conname = 'free_gift_redemptions_gift_id_fkey'
  ) THEN
    ALTER TABLE public.free_gift_redemptions
      ADD CONSTRAINT free_gift_redemptions_gift_id_fkey
      FOREIGN KEY (gift_id)
      REFERENCES public.gifts(id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_free_gift_redemptions_user_id
  ON public.free_gift_redemptions (user_id);

CREATE INDEX IF NOT EXISTS idx_free_gift_redemptions_gift_id
  ON public.free_gift_redemptions (gift_id);

-- Backfill gift_id for historical rows where matching gift still exists
UPDATE public.free_gift_redemptions r
SET gift_id = g.id
FROM public.gifts g
WHERE r.gift_id IS NULL
  AND r.gift_slug IS NOT NULL
  AND r.gift_slug = g.slug;

ALTER TABLE public.free_gift_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own free gift redemption" ON public.free_gift_redemptions;
CREATE POLICY "Users can read own free gift redemption"
  ON public.free_gift_redemptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.free_gift_redemptions FROM anon, authenticated;

-- 2. Drop legacy slug-parameter overload cleanly before defining UUID signature
DROP FUNCTION IF EXISTS public.claim_free_first_gift(
  UUID, TEXT, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT
);

CREATE OR REPLACE FUNCTION public.claim_free_first_gift(
  p_user_id UUID,
  p_gift_id UUID,
  p_features JSONB,
  p_feature_count INTEGER,
  p_finalised_at TIMESTAMPTZ DEFAULT NULL,
  p_expires_at TIMESTAMPTZ DEFAULT NULL,
  p_gift_title TEXT DEFAULT NULL,
  p_buyer_email TEXT DEFAULT NULL,
  p_buyer_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ;
  v_expires TIMESTAMPTZ;
  v_gift public.gifts%ROWTYPE;
  v_updated public.gifts%ROWTYPE;
  v_redemption_id UUID;
  v_free_txn TEXT;
BEGIN
  IF p_user_id IS NULL OR p_gift_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'already_claimed', false,
      'code', 'INVALID_INPUT',
      'reason', 'Missing user or gift identifier.'
    );
  END IF;

  IF p_feature_count IS NULL OR p_feature_count < 1 OR p_feature_count > 5 THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'already_claimed', false,
      'code', 'INVALID_FEATURE_COUNT',
      'reason', 'Keepsakes must include between 1 and 5 features.'
    );
  END IF;

  IF p_features IS NULL
     OR pg_catalog.jsonb_typeof(p_features) <> 'array'
     OR pg_catalog.jsonb_array_length(p_features) <> p_feature_count THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'already_claimed', false,
      'code', 'INVALID_FEATURES',
      'reason', 'Invalid keepsake features snapshot.'
    );
  END IF;

  -- Lock the target gift row before claiming the one-time free trial
  SELECT *
  INTO v_gift
  FROM public.gifts
  WHERE id = p_gift_id
    AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'already_claimed', false,
      'code', 'GIFT_NOT_FOUND',
      'reason', 'Gift draft not found for this account.'
    );
  END IF;

  IF v_gift.status = 'finalised' OR v_gift.active_payment_status = 'paid' THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'already_claimed', false,
      'code', 'ALREADY_FINALISED',
      'reason', 'This keepsake has already been finalised.'
    );
  END IF;

  v_now := COALESCE(p_finalised_at, pg_catalog.now());
  v_expires := COALESCE(p_expires_at, v_now + INTERVAL '90 days');

  -- Ensure profile row exists
  INSERT INTO public.profiles (id, free_gift_used)
  VALUES (p_user_id, false)
  ON CONFLICT (id) DO NOTHING;

  -- Atomic one-time insert guarded by UNIQUE(user_id)
  INSERT INTO public.free_gift_redemptions (user_id, gift_id, gift_slug, redeemed_at)
  VALUES (p_user_id, v_gift.id, v_gift.slug, v_now)
  ON CONFLICT (user_id) DO NOTHING
  RETURNING id INTO v_redemption_id;

  IF v_redemption_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'already_claimed', true,
      'code', 'FREE_GIFT_ALREADY_CLAIMED',
      'reason', 'Your free 1st gift has already been used on this account.'
    );
  END IF;

  UPDATE public.profiles
  SET free_gift_used = true,
      updated_at = v_now
  WHERE id = p_user_id;

  v_free_txn := 'FREE_' || pg_catalog.upper(
    pg_catalog.left(pg_catalog.replace(pg_catalog.gen_random_uuid()::TEXT, '-', ''), 18)
  );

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
    COALESCE(
      NULLIF(pg_catalog.btrim(p_gift_title), ''),
      NULLIF(pg_catalog.btrim(v_gift.title), ''),
      'Dearly Made Keepsake'
    ),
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
    pg_catalog.jsonb_build_object(
      'source', 'claim_free_first_gift',
      'buyer_email', NULLIF(pg_catalog.btrim(COALESCE(p_buyer_email, '')), ''),
      'buyer_name', NULLIF(pg_catalog.btrim(COALESCE(p_buyer_name, '')), ''),
      'purchased_features', p_features
    ),
    v_now
  );

  UPDATE public.gifts
  SET
    status = 'finalised',
    published_at = v_now,
    finalised_at = v_now,
    expires_at = v_expires,
    purchased_features = p_features,
    active_payment_status = 'paid',
    locked_at = COALESCE(locked_at, v_now),
    updated_at = v_now
  WHERE id = v_gift.id
    AND status = 'draft'
  RETURNING *
  INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to transition draft gift to finalised state.';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'already_claimed', false,
    'code', 'CLAIMED',
    'gift', pg_catalog.jsonb_build_object(
      'id', v_updated.id,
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
  UUID, UUID, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_free_first_gift(
  UUID, UUID, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT
) TO service_role;
