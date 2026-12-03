# Free Launch & Scaling Checklist (egamesbnsph)

## Completed
- **Step 1: Upstash Redis Free** (Singapore `ap-southeast-1`, Eviction ON). Keys added to local `.env` and connection verified (`PONG`, read/write roundtrip, rate limiter).
- **Step 2: Cloudflare R2 CORS (Local).** `http://localhost:3000` (`PUT`, `GET`, `HEAD`, `Content-Type`) is configured on the R2 bucket.
- **Code changes ready on local branch `fix/transaction-scam-holes`** (includes `feat/swap-cash-and-chat-ux`, `feat/redis-and-scale-setup`, and anti-scam patches).

## Pending (When Ready to Deploy)
- **Step 3: Merge to `main` and Deploy on Vercel Free**
  1. Merge `fix/transaction-scam-holes` into `main` and push to GitHub.
  2. Import the repo on https://vercel.com (Hobby Free for testing, upgrade to Pro or Railway once earning).
  3. Copy all environment variables from `.env.example` (Supabase, Prisma, R2, Upstash Redis, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`) into Vercel Project Settings and deploy.

- **Step 4: Add Live Domain to R2 CORS and Supabase Auth**
  1. In Cloudflare Dashboard > **R2** > your bucket > **Settings** > **CORS Policy**, add your live Vercel URL (and custom domain once purchased) using `docs/r2-cors.json` as the template.
  2. In Supabase Dashboard > **Authentication** > **URL Configuration**, add the live URL to Site URL and Redirect URLs.

- **Step 5: Cloudflare Free CDN and DDoS (Once Custom Domain Is Bought)**
  1. Add your custom domain to Cloudflare Free and point registrar nameservers to Cloudflare.
  2. Turn the orange cloud (**Proxied**) ON for your DNS records.
  3. Set **SSL/TLS** mode to **Full (strict)**.

- **Step 6: UptimeRobot Free (Keep App and Supabase Awake)**
  1. Add a lightweight DB ping option to `src/app/api/health/route.ts` so Supabase Free does not pause after 7 days of zero traffic.
  2. Create a free 5-minute HTTP monitor at https://uptimerobot.com pointing to `https://your-domain/api/health`.

- **Step 7: Sentry Free (Optional) and Grafana k6 Load Test**
  1. Create a Next.js project at https://sentry.io and run `npx @sentry/wizard@latest -i nextjs`.
  2. Install k6 (`winget install k6.k6`) and run `k6 run -e BASE_URL=https://your-domain scripts/load-test.js`.
