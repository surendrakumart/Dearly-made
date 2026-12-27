-- ============================================================================
-- 006_adorelet_premium_and_anon_checkout.sql
-- Adorelet Premium (INR 150 one-time 30-day pass with 30 gifts, login required)
-- + payment_type support on public.payments
-- + atomic row-locked server RPCs for granting and consuming pass gifts.
-- ============================================================================

-- 1. Create public.premium_passes table (written strictly by server-side service_role RPCs)
CREATE TABLE IF NOT EXISTS public.premium_passes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id UUID NULL REFERENCES public.payments(id) ON DELETE SET NULL,
  txnid TEXT NOT NULL UNIQUE,
  gifts_total INTEGER NOT NULL DEFAULT 30 CHECK (gifts_total > 0 AND gifts_total <= 100),
  gifts_remaining INTEGER NOT NULL DEFAULT 30 CHECK (gifts_remaining >= 0 AND gifts_remaining <= gifts_total),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'expired', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX IF NOT EXISTS idx_premium_passes_user_active
  ON public.premium_passes (user_id, status, expires_at DESC);

ALTER TABLE public.premium_passes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.premium_passes FROM anon, authenticated;
GRANT SELECT ON TABLE public.premium_passes TO authenticated;

DROP POLICY IF EXISTS "premium_passes_select_own" ON public.premium_passes;
CREATE POLICY "premium_passes_select_own"
  ON public.premium_passes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Extend public.payments cleanly for gift vs premium_pass payments
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_type TEXT NOT NULL DEFAULT 'gift';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'payments_payment_type_check'
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_payment_type_check
      CHECK (payment_type IN ('gift', 'premium_pass'));
  END IF;
END
$$;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS premium_pass_id UUID NULL REFERENCES public.premium_passes(id) ON DELETE SET NULL;

-- 3. Atomic RPC: Grant Adorelet Premium Pass on verified PayU settlement (idempotent by txnid)
CREATE OR REPLACE FUNCTION public.grant_adorelet_premium_pass(
  p_user_id UUID,
  p_payment_id UUID DEFAULT NULL,
  p_txnid TEXT DEFAULT NULL,
  p_gifts_total INTEGER DEFAULT 30,
  p_duration_days INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_clean_txnid TEXT := pg_catalog.btrim(COALESCE(p_txnid, ''));
  v_gifts_total INTEGER := GREATEST(1, LEAST(COALESCE(p_gifts_total, 30), 100));
  v_duration_days INTEGER := GREATEST(1, LEAST(COALESCE(p_duration_days, 30), 365));
  v_expires TIMESTAMPTZ := v_now + (v_duration_days || ' days')::INTERVAL;
  v_pass public.premium_passes%ROWTYPE;
  v_inserted BOOLEAN := FALSE;
BEGIN
  IF p_user_id IS NULL OR v_clean_txnid = '' THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVALID_INPUT',
      'reason', 'Missing user ID or transaction ID.'
    );
  END IF;

  INSERT INTO public.premium_passes (
    user_id,
    payment_id,
    txnid,
    gifts_total,
    gifts_remaining,
    starts_at,
    expires_at,
    status,
    created_at,
    updated_at
  )
  VALUES (
    p_user_id,
    p_payment_id,
    v_clean_txnid,
    v_gifts_total,
    v_gifts_total,
    v_now,
    v_expires,
    'active',
    v_now,
    v_now
  )
  ON CONFLICT (txnid) DO NOTHING
  RETURNING * INTO v_pass;

  IF v_pass.id IS NOT NULL THEN
    v_inserted := TRUE;
  ELSE
    SELECT *
    INTO v_pass
    FROM public.premium_passes
    WHERE txnid = v_clean_txnid
    LIMIT 1;
  END IF;

  IF p_payment_id IS NOT NULL AND v_pass.id IS NOT NULL THEN
    UPDATE public.payments
    SET premium_pass_id = v_pass.id
    WHERE id = p_payment_id
      AND premium_pass_id IS NULL;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'already_granted', NOT v_inserted,
    'pass', pg_catalog.jsonb_build_object(
      'id', v_pass.id,
      'user_id', v_pass.user_id,
      'txnid', v_pass.txnid,
      'gifts_total', v_pass.gifts_total,
      'gifts_remaining', v_pass.gifts_remaining,
      'starts_at', v_pass.starts_at,
      'expires_at', v_pass.expires_at,
      'status', v_pass.status
    )
  );
END;
$$;

-- 4. Atomic RPC: Consume 1 gift credit from an active Adorelet Premium Pass & finalise gift (unlimited features)
CREATE OR REPLACE FUNCTION public.consume_adorelet_premium_gift(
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
  v_now TIMESTAMPTZ := COALESCE(p_finalised_at, pg_catalog.now());
  v_gift_expires TIMESTAMPTZ := COALESCE(p_expires_at, v_now + INTERVAL '90 days');
  v_caller_uid UUID := auth.uid();
  v_gift public.gifts%ROWTYPE;
  v_pass public.premium_passes%ROWTYPE;
  v_remaining INTEGER;
  v_next_pass_status TEXT;
  v_audit_txnid TEXT;
BEGIN
  IF p_user_id IS NULL OR p_gift_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVALID_INPUT',
      'reason', 'Missing user or gift identifier.'
    );
  END IF;

  IF v_caller_uid IS NOT NULL AND v_caller_uid <> p_user_id THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'UNAUTHORIZED',
      'reason', 'You do not have permission to publish this gift.'
    );
  END IF;

  IF p_feature_count IS NULL OR p_feature_count < 1 THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVALID_FEATURE_COUNT',
      'reason', 'Gifts require at least 1 feature.'
    );
  END IF;

  IF p_features IS NULL
     OR pg_catalog.jsonb_typeof(p_features) <> 'array'
     OR pg_catalog.jsonb_array_length(p_features) <> p_feature_count THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVALID_FEATURES',
      'reason', 'Invalid keepsake features payload.'
    );
  END IF;

  -- Lock target gift row first and verify ownership + draft status
  SELECT *
  INTO v_gift
  FROM public.gifts
  WHERE id = p_gift_id
    AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'GIFT_NOT_FOUND',
      'reason', 'Gift draft not found for this account.'
    );
  END IF;

  IF v_gift.status <> 'draft' OR v_gift.active_payment_status = 'paid' THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'ALREADY_FINALISED',
      'reason', 'This keepsake has already been finalised.'
    );
  END IF;

  -- Mark any stale expired active passes as expired first
  UPDATE public.premium_passes
  SET status = 'expired',
      updated_at = v_now
  WHERE user_id = p_user_id
    AND status = 'active'
    AND expires_at <= v_now;

  -- Lock the earliest-expiring active pass that still has remaining gift credits
  SELECT *
  INTO v_pass
  FROM public.premium_passes
  WHERE user_id = p_user_id
    AND status = 'active'
    AND gifts_remaining > 0
    AND expires_at > v_now
  ORDER BY expires_at ASC, created_at ASC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'NO_ACTIVE_PREMIUM_PASS',
      'reason', 'No active Adorelet Premium pass with remaining gifts was found.'
    );
  END IF;

  v_remaining := v_pass.gifts_remaining - 1;
  v_next_pass_status := CASE WHEN v_remaining <= 0 THEN 'exhausted' ELSE 'active' END;

  UPDATE public.premium_passes
  SET gifts_remaining = v_remaining,
      status = v_next_pass_status,
      updated_at = v_now
  WHERE id = v_pass.id
    AND gifts_remaining > 0;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'NO_ACTIVE_PREMIUM_PASS',
      'reason', 'No active Adorelet Premium pass with remaining gifts was found.'
    );
  END IF;

  v_audit_txnid := 'PREM_' || pg_catalog.upper(pg_catalog.substr(pg_catalog.replace(pg_catalog.gen_random_uuid()::TEXT, '-', ''), 1, 18));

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
    payment_type,
    premium_pass_id,
    payment_status,
    payment_mode,
    status,
    paid_at,
    receipt_email_sent,
    payment_metadata
  )
  VALUES (
    p_user_id,
    v_gift.slug,
    COALESCE(NULLIF(pg_catalog.btrim(p_gift_title), ''), NULLIF(pg_catalog.btrim(v_gift.title), ''), 'Adorelet Keepsake'),
    p_feature_count,
    p_features,
    0,
    0,
    'INR',
    v_audit_txnid,
    'adorelet_premium',
    'gift',
    v_pass.id,
    'paid',
    'Adorelet Premium Pass',
    'paid',
    v_now,
    true,
    pg_catalog.jsonb_build_object(
      'source', 'adorelet_premium_rpc',
      'premium_pass_id', v_pass.id,
      'gifts_remaining_after', v_remaining,
      'buyer_email', NULLIF(pg_catalog.btrim(COALESCE(p_buyer_email, '')), ''),
      'buyer_name', NULLIF(pg_catalog.btrim(COALESCE(p_buyer_name, '')), '')
    )
  );

  UPDATE public.gifts
  SET status = 'finalised',
      finalised_at = v_now,
      published_at = v_now,
      expires_at = v_gift_expires,
      purchased_features = p_features,
      active_payment_status = 'paid',
      locked_at = COALESCE(locked_at, v_now),
      updated_at = v_now
  WHERE id = v_gift.id
    AND user_id = p_user_id
    AND status = 'draft'
  RETURNING * INTO v_gift;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unable to finalise draft gift %', p_gift_id;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'code', 'PUBLISHED_WITH_PREMIUM',
    'gift', pg_catalog.jsonb_build_object(
      'id', v_gift.id,
      'slug', v_gift.slug,
      'title', v_gift.title,
      'status', v_gift.status,
      'finalised_at', v_gift.finalised_at,
      'published_at', v_gift.published_at,
      'expires_at', v_gift.expires_at,
      'purchased_features', v_gift.purchased_features
    ),
    'pass', pg_catalog.jsonb_build_object(
      'id', v_pass.id,
      'gifts_total', v_pass.gifts_total,
      'gifts_remaining', v_remaining,
      'expires_at', v_pass.expires_at,
      'status', v_next_pass_status
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grant_adorelet_premium_pass(UUID, UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_adorelet_premium_pass(UUID, UUID, TEXT, INTEGER, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.consume_adorelet_premium_gift(UUID, UUID, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_adorelet_premium_gift(UUID, UUID, JSONB, INTEGER, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT) TO service_role;
