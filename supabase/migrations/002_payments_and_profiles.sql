-- ============================================================================
-- Dearly Made — 002 Payments, Profiles (Free 1st Gift) & Strict Finalisation RLS
-- Idempotent migration safe to run on Supabase PostgreSQL after 001.
-- ============================================================================

-- 1. User profiles table tracking 1-time free trial eligibility per account
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  free_gift_used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backfill profiles for any existing accounts created prior to this migration
INSERT INTO public.profiles (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Auto-create a profile row on every new Supabase Auth user signup
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, free_gift_used)
  VALUES (NEW.id, false)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- Enable RLS on profiles: owners can read their own profile; only server service_role writes
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- 2. Payments table recording Razorpay orders, verified payments, and receipts
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gift_id TEXT NOT NULL,
  gift_title TEXT,
  feature_count INTEGER NOT NULL CHECK (feature_count >= 1),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payments_user_created_idx
  ON public.payments (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS payments_gift_id_idx
  ON public.payments (gift_id);

-- Enable RLS on payments: owners can read their own receipts; writes strictly via server service_role
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own payments" ON public.payments;
CREATE POLICY "Users can read own payments"
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Tighten gifts RLS so client browsers can only create/update drafts.
-- Transitioning a gift from 'draft' -> 'finalised' happens exclusively via server-side
-- API routes (/api/razorpay-create-order for free 1st gift, /api/razorpay-verify for paid gifts)
-- authenticated with SUPABASE_SERVICE_ROLE_KEY.
DROP POLICY IF EXISTS "Owners can insert own gifts" ON public.gifts;
CREATE POLICY "Owners can insert own gifts"
  ON public.gifts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'draft'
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
  );
