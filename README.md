# Dearly Made

**Dearly Made** is a handcrafted digital keepsake studio for composing tactile, interactive gifts—letters, *Open When...* envelopes, 3-layer watercolor & photo-petal bouquets, Polaroid walls, photo-booth strips, 3D Memory Universe star galaxies, foil scratch cards, pop balloons, voice notes, and custom Visual & Heart QR codes.

Drafts stay private and local-first in the browser while you craft. When you seal a keepsake, it publishes to a private, unindexed 90-day share link protected by Supabase Row Level Security and becomes permanently read-only so recipients unwrap it exactly as you made it.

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
| `VITE_SENTRY_DSN` | Client (`VITE_`) | Optional | Sentry DSN for client error & checkout failure monitoring in production. |
| `SUPABASE_URL` | Server-only (`api/*`) | Required for PayU API routes | Your Supabase project URL used by Vercel Serverless Functions. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only (`api/*`) | Required for PayU API routes | Supabase service role key (never expose to browser or prefix with `VITE_`). |
| `PAYU_KEY` | Server-only (`api/*`) | Required for PayU checkout | PayU Merchant Key used strictly server-side to sign requests and verify callbacks/webhooks. |
| `PAYU_SALT` | Server-only (`api/*`) | Required for PayU checkout | PayU Merchant Salt (v1) used strictly server-side for SHA-512 signing and verification. |
| `PAYU_MODE` | Server-only (`api/*`) | Required (`test` or `live`) | Selects PayU test sandbox (`test.payu.in`) or live production (`secure.payu.in` / `info.payu.in`). Defaults to `test`. |
| `APP_BASE_URL` | Server-only (`api/*`) | Required for callbacks & receipts | Canonical HTTPS origin (e.g. `https://dearlymade.com`, no trailing slash) used for PayU `surl`/`furl` and receipt links. |
| `BREVO_API_KEY` | Server-only (`api/*`) | Recommended | Brevo transactional API key used to send a single payment confirmation email upon verified payment. |
| `BREVO_SENDER_EMAIL` | Server-only (`api/*`) | Optional | Verified sender email address for Brevo receipt emails (defaults to `hello@dearlymade.com`). |
| `BREVO_SENDER_NAME` | Server-only (`api/*`) | Optional | Display sender name for Brevo receipt emails (defaults to `Dearly Made`). |
| `SENTRY_DSN` | Server-only (`api/*`) | Optional | Server Sentry DSN for sanitized webhook/verification failure alerts (secrets stripped). |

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

## Supabase Database Setup

Run the idempotent SQL migrations in order in your Supabase SQL Editor (or via the Supabase CLI):

1. [`supabase/migrations/001_initial_security_and_features.sql`](supabase/migrations/001_initial_security_and_features.sql)
2. [`supabase/migrations/002_payments_and_profiles.sql`](supabase/migrations/002_payments_and_profiles.sql)
3. [`supabase/migrations/003_payu_payments.sql`](supabase/migrations/003_payu_payments.sql)

Together, these migrations provision:
- `public.gifts` lifecycle, 90-day expiry (`status`, `finalised_at`, `expires_at`), Cloudinary cleanup tracking (`media_public_ids`), and view tracking (`view_count`, `first_opened_at`) columns
- Strict Row Level Security (RLS) policies scoped to `auth.uid() = user_id`: browser clients may only insert/update `status = 'draft'` rows, while finalisation (`status = 'finalised'`) happens exclusively server-side after free-trial or PayU verification
- `public.profiles` (`free_gift_used`) with an automatic signup trigger (`on_auth_user_created_profile`) enforcing 1 free trial gift per verified account
- `public.payments` storing PayU `txnid`, `payu_mihpayid` (unique partial indexes to block replay), `payment_provider`, `payment_status`, `payment_amount`, `payment_mode`, and `receipt_email_sent` (with historical columns preserved safely)
- `public.increment_gift_view(gift_slug)` RPC for atomic once-per-session recipient view counting
- `public.gift_reports` table with write-only public report submission RLS

---

## Deployment Notes (Vercel)

Dearly Made is configured for Vite SPA + Vercel Serverless Functions (`api/payu/initiate.js`, `api/payu/callback.js`, `api/payu/webhook.js`, `api/payu/verify.js`) on **Vercel**:

1. **Import the repository** in Vercel with the Vite preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. **Add environment variables** in **Project Settings → Environment Variables**:
   - Client variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_SENTRY_DSN` *(optional)*
   - Server-only variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYU_KEY`, `PAYU_SALT`, `PAYU_MODE`, `APP_BASE_URL`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `SENTRY_DSN` *(optional)*
3. **Configure PayU Webhook URL:** Set your PayU merchant dashboard S2S/webhook URL to `https://<your-domain>/api/payu/webhook`. (`GET /api/payu/webhook` returns `200 OK` JSON for URL health checks.)
4. **SPA Routing, API Functions & Static Caching:** [`vercel.json`](vercel.json) keeps `/api/*` routed to Vercel Serverless Functions while rewriting SPA routes (`/create`, `/dashboard`, `/gift/:slug`, `/support`, `/privacy`, `/terms`, `/login`) to `/index.html`, serving static SEO/verification files directly, and setting immutable cache headers on `/flowers`, `/wraps`, and `/effects`.
5. **Supabase Auth Redirect URLs:** Add your Vercel production domain (and preview URLs if used) under **Authentication → URL Configuration** in Supabase so 6-digit Email OTP and sign-in redirects succeed.
6. **CI Verification:** Every push to `main` and pull request runs `.github/workflows/ci.yml` (`npm ci`, `npm run typecheck`, `npm test`, `npm run build`).
