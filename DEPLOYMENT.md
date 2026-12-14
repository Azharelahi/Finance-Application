# Deploying (free tier)

Recommended stack (all free tiers):

- **App hosting**: Vercel Hobby (free)
- **Database**: Supabase free Postgres (500 MB, pauses after 7 days of inactivity)
- **File storage**: Supabase Storage (1 GB, free)
- **Email**: Resend free tier (3,000 emails/month, 100/day)

## 1. Supabase (database + storage)

1. Create a project at https://supabase.com/dashboard (free tier, region closest to your Vercel region).
2. **Database** → Settings → Database → Connection string:
   - `DATABASE_URL` = **Session pooler** connection string (pooler host, port **5432**). Required: Better Auth sign-up runs in a DB transaction, which the Transaction pooler (port 6543) cannot support (`P2028` errors).
   - `DIRECT_URL` = direct connection string (port 5432) — used by Prisma migrations
3. **Storage** → New bucket → name `receipts`, private (default). Copy the service role key from Settings → API.

## 2. Resend (email)

1. Sign up at https://resend.com (free tier).
2. Add and verify a domain, or use the onboarding subdomain for testing.
3. Create an API key → use the SMTP relay:
   - `SMTP_HOST=smtp.resend.com`
   - `SMTP_PORT=465`
   - `SMTP_USER=resend`
   - `SMTP_PASSWORD=<your Resend API key>`
   - `EMAIL_FROM=Finance App <no-reply@your-domain.com>`

## 3. Vercel (app)

1. Push the repo to GitHub.
2. Import the project at https://vercel.com/new (Hobby plan, free).
3. Set the environment variables (Settings → Environment Variables) for Production:
   - `DATABASE_URL`, `DIRECT_URL`
   - `BETTER_AUTH_SECRET` — generate with `npx auth secret`
   - `BETTER_AUTH_URL` — your Vercel production URL
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_RECEIPT_BUCKET=receipts`
4. Vercel auto-detects `vercel-build` in `package.json`:
   `prisma generate && prisma migrate deploy && next build --webpack`
   This applies pending migrations on deploy.
5. Deploy. Vercel assigns a production URL.

## 4. Post-deploy

- Visit the app, sign up, verify auth works.
- (Optional) Create an admin user: connect to Supabase SQL editor and run
  `UPDATE "user" SET role = 'admin' WHERE email = 'you@example.com';`
  Then the Admin item appears in the sidebar.
- The monthly summary job is exposed at `POST /api/jobs/monthly-summary` (session-required). Trigger it manually or wire a free cron (e.g. Vercel Cron, GitHub Actions schedule) to call it.

## Free-tier caveats

- Supabase free Postgres pauses after 7 days of inactivity; first request after pause takes ~30s.
- Vercel Hobby is for non-commercial personal use; function execution is capped at 5 min.
- Resend free tier is capped at 100 emails/day and 3,000/month.
- Receipt storage is 1 GB on Supabase free tier.

## Local development

```sh
cp .env.example .env
# fill in DATABASE_URL (local Postgres) and BETTER_AUTH_SECRET
npm install
npm run db:migrate
npm run dev
```

Storage falls back to `./data/receipts` when `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` are unset.
Email falls back to console logging when `SMTP_HOST` is unset.
