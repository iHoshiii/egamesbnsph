# Free Launch & Scaling Checklist (mlbnsph)

## Completed
- **Upstash Redis Free:** Singapore (`ap-southeast-1`, Eviction ON). Live in `.env` for distributed rate limiting, caching, and AES-256-GCM encrypted 6-digit signup OTP storage.
- **Cloudflare R2 CORS (Local):** `http://localhost:3000` (`PUT`, `GET`, `HEAD`, `Content-Type`) configured on the R2 bucket.
- **Brevo Transactional Email:** API key verified (HTTP 200, IP blocking deactivated) for 6-digit signup verification codes and password reset links.
- **Auth, Anti-Spam, & Monitoring:** Google/Facebook OAuth, 3-way account binding, Remember me cookies, live username availability check, honeypot + disposable email blocker, Cloudflare Turnstile widget (activates when keys are set), `@sentry/nextjs` v11 wired into client/server/edge instrumentation and error boundaries, and throttled DB keep-alive on `/api/health`.
- **Production Env File:** Local `.env.prod` created (ignored by `.gitignore` via `.env.*`) for bulk paste into Vercel.

## Pending (When Ready to Deploy)
- **Step 1: Merge via `dev` to `main` and Deploy on Vercel Free**
  1. Push `feat/auth-otp-and-security` to GitHub, open a PR into `dev`, then PR `dev` into `main`.
  2. Import `iHoshiii/mlbnsph` on https://vercel.com (Hobby Free), skip Optional Integrations (Prisma Postgres / Supabase), and paste `.env.prod` into Project Settings > Environment Variables.
  3. Set **Install Command** to `npm install --force` (until `@rolldown/binding-wasm32-wasi` is removed from `package.json`) and deploy.

- **Step 2: Connect Live `.vercel.app` URL Across Services**
  1. **Supabase > Authentication > URL Configuration:** Set Site URL to `https://<your-app>.vercel.app` and add `https://<your-app>.vercel.app/**` to Redirect URLs. Confirm **Enable Manual Linking** is ON under Sign In / Providers > Auth Settings.
  2. **Cloudflare R2 > Bucket > Settings > CORS:** Add `https://<your-app>.vercel.app` (template in `docs/r2-cors.json`).
  3. **Cloudflare Turnstile (Optional):** Add `<your-app>.vercel.app` to widget hostnames, paste `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` in Vercel, and enable Captcha in Supabase Attack Protection.
  4. **GitHub Repo Secrets:** Set `SITE_URL=https://<your-app>.vercel.app` and `CRON_SECRET` for `.github/workflows/transaction-timers.yml` (runs on `main` only).

- **Step 3: UptimeRobot Free (Keep Supabase Free Awake)**
  1. Create a free 5-minute HTTP monitor at https://uptimerobot.com pointing to `https://<your-app>.vercel.app/api/health`.

- **Step 4: Sentry DSN (Optional) & Load Test**
  1. `@sentry/nextjs` is already installed and wired. Paste your DSN into `NEXT_PUBLIC_SENTRY_DSN` in Vercel to activate live error tracking.
  2. Run `k6 run -e BASE_URL=https://<your-app>.vercel.app scripts/load-test.js` (`winget install k6.k6`).

- **Step 5: Custom Domain Later (`.com` or `.net`, Optional)**
  1. Add domain in Vercel > Settings > Domains and create the DNS records in Cloudflare with **DNS only (grey cloud)** so Vercel SSL works without redirect loops.
  2. Set `NEXT_PUBLIC_SITE_URL` in Vercel, update Supabase/R2/Turnstile/GitHub Secrets, verify the domain in Brevo (`BREVO_SENDER_EMAIL=noreply@your-domain`), submit Google Cloud Branding Verification, and publish the Meta App.
