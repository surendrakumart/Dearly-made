# Adorelet

**Adorelet** is a handcrafted digital keepsake studio for composing tactile, interactive gifts—letters, *Open When...* envelopes, 3-layer watercolor & photo-petal bouquets, Polaroid walls, photo-booth strips, 3D Memory Universe star galaxies, foil scratch cards, pop balloons, voice notes, and custom Visual & Heart QR codes.

Drafts stay private and local-first in the browser while you craft. When you seal a keepsake, it publishes to a private, unindexed 90-day share link (`noindex, nofollow`) protected by Supabase Row Level Security and becomes permanently read-only so recipients unwrap it exactly as you made it.

---

## Pricing & Feature Rules

All pricing and feature-lock enforcement happens strictly on the server (`api/_pricing.js`, `api/payu/*`, `api/gifts/claim-free.js`, `api/gifts/use-premium.js`):

- **1st Gift Free (All 5 Features Included):** Email-verified, non-anonymous accounts get **1 free keepsake worth ₹0** with up to **all 5 features** included, enforced atomically by the `claim_free_first_gift` Supabase RPC and `public.free_gift_redemptions` (`UNIQUE(user_id)`), even if a gift is later deleted.
- **Paid Keepsake Tiers (INR, No Login Required):**
  - **1 feature:** ₹10
  - **2–3 features:** ₹15
  - **4–5 features:** ₹20
  - Guests can pay via PayU without signing in (powered by Supabase anonymous auth + email receipt & gift-link delivery via Brevo).
- **Adorelet Premium (₹150 One-Time, Login Required):** Unlocks a **30-day pass with 30 keepsake gifts** (1–5 features per gift), stored in `public.premium_passes` and deducted atomically server-side via `consume_adorelet_premium_gift`.
- **Hard Feature Cap:** Keepsakes support **1 to 5 features** maximum; 0 or >5 features are rejected server-side (`400`).

---

## Local Setup

### Prerequisites
- **Node.js 24+** (or Node.js 22+)
- **npm 10+**

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

| Variable | Scope | Required | Description |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Client (`VITE_`) | Required for cloud publish & auth | Your Supabase project URL (`https://<ref>.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | Client (`VITE_`) | Required for cloud publish & auth | Your Supabase publishable/anon key (safe for browser use with RLS enabled). |
| `VITE_CLOUDINARY_CLOUD_NAME` | Client (`VITE_`) | Required for cloud photo/audio hosting | Cloudinary cloud name for unsigned keepsake media uploads. |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Client (`VITE_`) | Required for cloud photo/audio hosting | Unsigned Cloudinary upload preset used when sealing a keepsake. |
| `VITE_SENTRY_DSN` | Client (`VITE_`) | Optional | Sentry DSN for client error & checkout failure monitoring (`sendDefaultPii: false`, URL/secret scrubbing active). |
| `SUPABASE_URL` | Server-only (`api/*`) | Required for PayU & free-claim routes | Your Supabase project URL used by Vercel Serverless Functions. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only (`api/*`) | Required for PayU & free-claim routes | Supabase service role key (never expose to browser or prefix with `VITE_`). |
| `PAYU_KEY` | Server-only (`api/*`) | Required for PayU checkout | PayU Merchant Key used strictly server-side to sign requests and verify callbacks/webhooks. |
| `PAYU_SALT` | Server-only (`api/*`) | Required for PayU checkout | PayU Merchant Salt (v1) used strictly server-side for SHA-512 signing and verification. |
| `PAYU_MODE` | Server-only (`api/*`) | Required (`test` or `live`) | Selects PayU test sandbox (`test.payu.in`) or live production (`secure.payu.in` / `info.payu.in`). Defaults to `test`. |
| `APP_BASE_URL` | Server-only (`api/*`) | Required for callbacks & receipts | Canonical HTTPS origin (e.g. `https://dearly-made.vercel.app`, no trailing slash) used for PayU `surl`/`furl` and receipt links. |
| `BREVO_API_KEY` | Server-only (`api/*`) | Recommended | Brevo transactional API key used to send a single payment confirmation email upon verified payment. |
| `BREVO_SENDER_EMAIL` | Server-only (`api/*`) | Optional | Verified sender email address for Brevo receipt emails. |
| `BREVO_SENDER_NAME` | Server-only (`api/*`) | Optional | Display sender name for Brevo receipt emails (`Adorelet`). |
| `SENTRY_DSN` | Server-only (`api/*`) | Optional | Server Sentry DSN for sanitized webhook/verification failure alerts (secrets/PII stripped). |

> **Local-first mode:** Without Supabase or Cloudinary keys, the Craft Studio still runs locally using browser `localStorage` so you can design and preview keepsakes offline.

### 3. Run the development server
```bash
npm run dev
```
The app runs at `http://localhost:3000`.

### 4. Verify types, tests, and production build
```bash
npm run typecheck
npm test
npm run build
```

---

## Supabase Database & RPC Setup

Run the numbered, idempotent SQL migrations **in order** in your Supabase SQL Editor (or via Supabase CLI):

1. [`supabase/migrations/001_initial_security_and_features.sql`](supabase/migrations/001_initial_security_and_features.sql)
2. [`supabase/migrations/002_payments_and_profiles.sql`](supabase/migrations/002_payments_and_profiles.sql)
3. [`supabase/migrations/003_payu_payments.sql`](supabase/migrations/003_payu_payments.sql)
4. [`supabase/migrations/004_rls_free_gift_and_feature_lock.sql`](supabase/migrations/004_rls_free_gift_and_feature_lock.sql)
5. [`supabase/migrations/005_free_gift_rpc_hardening.sql`](supabase/migrations/005_free_gift_rpc_hardening.sql)
6. [`supabase/migrations/006_adorelet_premium_and_anon_checkout.sql`](supabase/migrations/006_adorelet_premium_and_anon_checkout.sql)

*(An earlier archival migration [`20261215_gift_lifecycle_rls.sql`](supabase/migrations/20261215_gift_lifecycle_rls.sql) is kept in the folder for historical reference; fresh setups should run `001` through `006` cleanly.)*

Together, migrations `001`–`006` provision:
- `public.gifts` lifecycle, 90-day expiry (`status`, `finalised_at`, `published_at`, `expires_at`), Cloudinary cleanup tracking (`media_public_ids`), pending-checkout feature lock (`purchased_features`, `active_payment_status`, `locked_at`), and view tracking (`view_count`, `first_opened_at`)
- Strict Row Level Security (RLS) policies + `enforce_gift_security_invariants` trigger scoped to `auth.uid() = user_id`: browser clients may only insert/update `status = 'draft'` rows, while finalisation (`status = 'finalised'`) happens exclusively server-side via `/api/gifts/claim-free`, `/api/gifts/use-premium`, or PayU verification
- Safe public recipient projection (`public.public_gifts` view & `public.get_public_gift_by_slug` RPC) exposing only non-sensitive keepsake data for active non-expired links
- `public.free_gift_redemptions` (`UNIQUE(user_id)` with `gift_id ON DELETE SET NULL`) + atomic `public.claim_free_first_gift(p_user_id, p_gift_id, p_gift_slug, p_features)` RPC (`SET search_path = ''`) enforcing 1 free keepsake (1–5 features) per email-verified, non-anonymous account even across deletions or concurrent requests
- `public.premium_passes` + atomic `public.grant_adorelet_premium_pass` and `public.consume_adorelet_premium_gift` RPCs powering Adorelet Premium (₹150 / 30 gifts / 30 days)
- `public.payments` storing PayU `txnid`, `payu_mihpayid` (unique partial indexes to block replay), `payment_type` (`gift` | `premium_pass`), `premium_pass_id`, `purchased_features`, `payment_provider`, `payment_status`, `payment_amount`, `payment_mode`, and `receipt_email_sent`
- `public.increment_gift_view(gift_slug)` RPC for atomic once-per-session recipient view counting
- `public.gift_reports` table with write-only public report submission RLS

---

## Cloudinary Upload Preset Hardening (Manual Console Checklist)

Because client photo/audio sealing uses an unsigned preset (`VITE_CLOUDINARY_UPLOAD_PRESET`), configure these restrictions directly in **Cloudinary Console → Settings → Upload → Upload Presets → Edit Preset**:

- **Signing Mode:** Unsigned
- **Folder Scoping:** Lock preset uploads to a dedicated folder (e.g. `dearly-made`)
- **Overwrite & Naming:** Disable **Overwrite**, enable **Unique filename** (`Use filename` optional + `Unique filename: true`) so existing recipient keepsake assets cannot be overwritten
- **Allowed Formats:** Restrict explicitly to `jpg,jpeg,png,webp,gif,avif,heic,mp3,wav,m4a,ogg,webm` (blocks `.svg`, `.html`, `.js`, executables)
- **Max File Size Limits:** Enforce max image size (`20 MB` pre-transform / `10 MB` post-compression) and max video/audio size (`5 MB`) matching `src/lib/mediaUpload.ts`
- **Access Control:** Keep `delivery_type: upload`, disable raw HTML/script uploads, and configure Cloudinary auto-cleanup or scheduled pruning if needed alongside Supabase `media_public_ids` tracking

---

## Deployment Notes (Vercel), PWA & CI

Adorelet runs as a Vite React SPA + Vercel Serverless Functions (`api/gifts/claim-free.js`, `api/gifts/eligibility.js`, `api/gifts/use-premium.js`, `api/payu/initiate.js`, `api/payu/callback.js`, `api/payu/webhook.js`, `api/payu/verify.js`) on **Vercel**:

1. **Import the repository** in Vercel with the Vite preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. **Add environment variables** in **Project Settings → Environment Variables** (never prefix server secrets with `VITE_`).
3. **Configure PayU Webhook URL:** Set your PayU merchant dashboard S2S/webhook URL to `https://dearly-made.vercel.app/api/payu/webhook` (or your custom domain). `GET /api/payu/webhook` returns `200 OK` JSON for URL health checks.
4. **PWA & Cache Safety:** [`public/sw.js`](public/sw.js) strictly caches only same-origin immutable static assets (`/assets/`, `/flowers/`, `/wraps/`, `/effects/`, `/pwa-*.png`, `/apple-touch-icon.png`, `/favicon.svg`) and bypasses `/api/*`, HTML navigations, cross-origin Supabase/PayU/Cloudinary requests, and `?payment=` / `?draft=` / `?checkout=` URLs. [`vercel.json`](vercel.json) excludes `/api/*`, `sw.js`, `manifest.webmanifest`, and PWA icons from the SPA HTML rewrite.
5. **Supabase Auth Redirect URLs:** Add `https://dearly-made.vercel.app` (and any preview URLs) under **Authentication → URL Configuration** in Supabase so Email OTP and sign-in redirects succeed.
6. **Lockfiles & CI:** Both `package-lock.json` and `bun.lock` exist in the repository; `.github/workflows/ci.yml` installs with `npm install` (preserving `"esbuild": "^0.28.0"`) and runs `npm run typecheck`, `npm test`, and `npm run build` on every push to `main` and pull request.
