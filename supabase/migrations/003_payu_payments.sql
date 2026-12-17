-- ============================================================================
-- Dearly Made — 003 PayU Hosted Checkout Migration
-- Idempotent migration safe to run on Supabase PostgreSQL after 002.
-- Preserves all historical payment rows and existing columns cleanly.
-- ============================================================================

-- 1. Allow PayU rows without populating legacy provider order IDs
ALTER TABLE public.payments
  ALTER COLUMN razorpay_order_id DROP NOT NULL;

-- 2. Expand legacy status constraint to permit 'pending' alongside 'created', 'paid', 'failed'
DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.payments'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ~* '\bstatus\b'
  LOOP
    EXECUTE format('ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check
  CHECK (status IN ('created', 'pending', 'paid', 'failed'));

-- 3. Add PayU Hosted Checkout & idempotent receipt email columns
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS txnid TEXT,
  ADD COLUMN IF NOT EXISTS payu_mihpayid TEXT,
  ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'payu',
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_amount NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS payment_mode TEXT,
  ADD COLUMN IF NOT EXISTS receipt_email_sent BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payment_metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.payments'::regclass
      AND conname = 'payments_payment_status_check'
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_payment_status_check
      CHECK (payment_status IN ('pending', 'paid', 'failed'));
  END IF;
END $$;

-- 4. Unique partial indexes to block replay attacks on PayU txnid & mihpayid
CREATE UNIQUE INDEX IF NOT EXISTS payments_txnid_uidx
  ON public.payments (txnid)
  WHERE txnid IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS payments_payu_mihpayid_uidx
  ON public.payments (payu_mihpayid)
  WHERE payu_mihpayid IS NOT NULL;

CREATE INDEX IF NOT EXISTS payments_gift_created_idx
  ON public.payments (gift_id, created_at DESC);

-- 5. Backfill payment_status & payment_amount for existing historical rows safely
UPDATE public.payments
SET
  payment_status = CASE
    WHEN status = 'paid' THEN 'paid'
    WHEN status = 'failed' THEN 'failed'
    ELSE 'pending'
  END,
  payment_amount = COALESCE(payment_amount, ROUND(amount_paise / 100.0, 2)),
  payment_provider = CASE
    WHEN razorpay_order_id IS NOT NULL AND txnid IS NULL THEN 'legacy'
    ELSE COALESCE(NULLIF(payment_provider, ''), 'payu')
  END
WHERE txnid IS NULL
  AND (
    payment_amount IS NULL
    OR (status = 'paid' AND payment_status <> 'paid')
    OR (status = 'failed' AND payment_status <> 'failed')
  );
