# Finance Application

A private, multi-user personal finance web app for tracking accounts, income, expenses, categories, receipts, and recurring transactions.

Built with Next.js App Router and TypeScript, the application uses PostgreSQL through Prisma, Better Auth for email/password authentication, Zod for validation, and server-side owner scoping for all financial data.

**Repository:** https://github.com/Azharelahi/Finance-Application

## Features

- **Email/password authentication** with protected dashboard routes, session management, and password reset email.
- **Account management** for cash, checking, savings, credit card, investment, and other account types.
- **Category management** for income, expense, or shared categories.
- **Transaction management** for creating, viewing, editing, and permanently deleting income and expense records.
- **Search, filtering, and pagination** for transactions, including description, account, category, type, date range, and minor-unit amount filters.
- **CSV export** for the currently selected transaction filters.
- **Account balances** derived from each account's opening balance plus income minus expenses.
- **Receipt attachments** for transactions with local development storage or private Supabase Storage in production.
- **Recurring transactions** with daily, weekly, monthly, quarterly, or yearly cadences and configurable intervals, dates, timezone, and end dates.
- **Password reset** through SMTP or console logging during local development.
- **Responsive dashboard navigation** and guided setup states for first-time users.
- **Admin role support** in the authentication model and server authorization helpers.

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 App Router, React 19 |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma 7 with the PostgreSQL adapter |
| Authentication | Better Auth |
| Validation | Zod |
| Email | Nodemailer with SMTP or console fallback |
| Receipt storage | Supabase Storage or local filesystem |
| Styling | Global CSS |

## Application Routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing page |
| `/sign-in` | Sign in |
| `/sign-up` | Create an account |
| `/forgot-password` | Request a password reset |
| `/reset-password` | Complete a password reset |
| `/dashboard` | Welcome view and current balances by account |
| `/dashboard/manage` | Create, edit, archive, and restore accounts and categories |
| `/dashboard/transactions` | Search, filter, create, and export transactions |
| `/dashboard/transactions/[id]` | View a transaction and receipt |
| `/dashboard/transactions/[id]/edit` | Edit a transaction |
| `/dashboard/recurring` | Create, edit, pause, resume, and delete recurring rules |
| `/dashboard/archives` | Review and restore archived accounts and categories |

Protected dashboard routes require an authenticated session.

## Money and Date Rules

- Money is stored as positive integer **minor units**, not floating-point values.
- Each transaction also stores its three-letter currency code.
- Account balances are calculated by currency:

  ```text
  balance = opening balance + income - expenses
  ```

- The app does not convert or combine unlike currencies.
- Account opening balances use signed minor units, so negative balances are supported.
- Transaction dates are stored as PostgreSQL `DATE` values at UTC midnight. The UI treats dates as calendar dates rather than timezone-dependent timestamps.
- Amount entry is capped at `2,000,000,000` minor units.
- The recurring job uses the rule's configured cadence and timezone fields.

## Security and Ownership

Financial records are private to their owner.

- Prisma queries for accounts, categories, transactions, receipts, and recurring rules are scoped to the authenticated user's ID.
- Cross-user references are rejected for account and category writes.
- Archived accounts and categories remain hidden from active selectors, while existing history can still retain or edit those references where supported.
- Admin role support is stored by Better Auth and checked with server-side helpers; it must not be granted from client form input.
- Password reset tokens are handled by Better Auth, and password reset delivery failures do not reveal whether an email exists.
- Production authentication requires an explicit strong `BETTER_AUTH_SECRET` and SMTP configuration.
- Never commit database credentials, auth secrets, SMTP passwords, or Supabase service-role keys.

## Requirements

- Node.js 20.19 or newer
- Node.js 24 is recommended for Prisma 7
- npm 10 or newer
- PostgreSQL
- SMTP credentials for password reset email in production

## Local Development

### 1. Clone and install

```bash
git clone https://github.com/Azharelahi/Finance-Application.git
cd Finance-Application
npm install
```

### 2. Configure environment variables

Create a `.env` file in the repository root:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
BETTER_AUTH_SECRET="replace-with-a-long-random-secret"
BETTER_AUTH_URL="http://localhost:3000"

# Optional local SMTP configuration
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
EMAIL_FROM="Finance App <no-reply@example.com>"

# Optional local receipt storage override
RECEIPT_STORAGE_PATH="./data/receipts"

# Optional Supabase Storage configuration
SUPABASE_URL=""
SUPABASE_SERVICE_ROLE_KEY=""
SUPABASE_RECEIPT_BUCKET="receipts"
```

Generate a secure auth secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

For Prisma migrations, `DATABASE_URL` must be usable directly for migrations. Hosted providers may also need a separate direct connection URL for Prisma tooling.

### 3. Apply migrations

Create or update the local database:

```bash
npm run db:migrate -- --name init
npm run db:generate
```

For an already initialized database, applying committed migrations is sufficient:

```bash
npm run db:deploy
npm run db:generate
```

### 4. Start the app

```bash
npm run dev
```

Open http://localhost:3000.

In local development:

- SMTP is optional. Without `SMTP_HOST`, password reset links are logged to the server console.
- Receipt storage uses `./data/receipts` unless Supabase Storage is configured.
- The `BETTER_AUTH_SECRET` falls back to a development-only value outside production.

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes in production | Better Auth signing secret |
| `BETTER_AUTH_URL` | Yes in production | Public base URL of the application |
| `SMTP_HOST` | Yes in production | SMTP server hostname |
| `SMTP_PORT` | No | SMTP port; defaults to `587` |
| `SMTP_USER` | No | SMTP authentication username |
| `SMTP_PASSWORD` | No | SMTP authentication password |
| `EMAIL_FROM` | No | Password reset sender address |
| `SUPABASE_URL` | No | Supabase project URL for receipt storage |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Supabase service-role key for private receipt storage |
| `SUPABASE_RECEIPT_BUCKET` | No | Receipt bucket; defaults to `receipts` |
| `RECEIPT_STORAGE_PATH` | No | Local receipt directory; defaults to `./data/receipts` |
| `DIRECT_URL` | Provider-dependent | Direct PostgreSQL URL used by some hosted migration setups |

For password reset email, configure `SMTP_HOST` and the matching port/authentication settings. If SMTP is not configured outside production, the app writes reset delivery output to the server console.

## Database Commands

```bash
npm run db:generate  # Generate the Prisma client
npm run db:migrate   # Create and apply a migration in development
npm run db:deploy    # Apply committed migrations in production
npm run db:studio    # Open Prisma Studio
```

Create a named local migration with:

```bash
npm run db:migrate -- --name <migration_name>
```

Committed migrations live in `prisma/migrations/`.

## Development Commands

```bash
npm run dev       # Start Next.js development server
npm run lint      # Run ESLint
npm run typecheck # Generate Prisma types and run TypeScript checks
npm run build     # Generate Prisma types and create a production build
npm run start     # Start the production server
```

The `predev`, `prebuild`, and `pretypecheck` scripts generate Prisma artifacts before those commands run.

## Transactions

A transaction requires an active account owned by the signed-in user and a positive amount. Supported fields include:

- Account
- Optional category
- Income or expense type
- Minor-unit amount
- Currency inherited from the account
- Calendar date
- Description, up to 240 characters

Editing is owner-scoped. Existing transactions can continue to reference archived accounts or categories. Active transaction forms do not allow unrelated user records or incompatible account/category references.

## CSV Export

The transaction page exports the active filters at:

```text
GET /api/dashboard/transactions.csv
```

The route streams results in chunks of 500 and includes:

- Date
- Description
- Type
- Account
- Category
- Currency
- Amount in minor units

Exported text fields are CSV-escaped, and spreadsheet formula-prefix characters are neutralized.

## Receipt Attachments

Receipts are attached to transactions and limited to 5 MB.

Supported types:

- JPEG
- PNG
- GIF
- WebP
- PDF

Uploads are checked against both their reported MIME type and file signature. Storage keys are opaque, and downloads require server-side ownership authorization.

### Local storage

Set `RECEIPT_STORAGE_PATH` or use the default `./data/receipts` directory.

### Supabase Storage

Create a private bucket named `receipts`, then set:

```dotenv
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
SUPABASE_RECEIPT_BUCKET="receipts"
```

The service-role key is server-only and must never be exposed to browser code.

## Recurring Transactions

Recurring rules support:

- Daily, weekly, monthly, quarterly, and yearly cadences
- Custom interval values
- Start, next-run, and optional end dates
- Timezone and description fields
- Active and paused states
- Owner-scoped account and category references

Due rules are processed by:

```http
POST /api/jobs/recurring
```

The route requires an authenticated session. It processes all due rules, creates missing transactions through a database transaction, and advances the next-run date. Existing generated transactions are detected with a rule/occurrence-date check before a rule is advanced, making repeated job runs safe against duplicates.

Example manual request:

```bash
curl -i -X POST http://localhost:3000/api/jobs/recurring \
  --cookie "better-auth.session_token=YOUR_SESSION_TOKEN"
```

For scheduled use in production, call this endpoint periodically from Vercel Cron, GitHub Actions, or another scheduler. The route does not require a separate job secret, so keep the authenticated session or place the endpoint behind an additional server-side scheduler protection if needed.

## Dashboard Reporting Components

The repository includes server-side dashboard aggregation and accessible SVG chart components for currency-specific:

- Income and expense summaries
- Spending by category
- Income and expense trends
- Daily buckets for ranges up to 62 days
- Monthly buckets for longer ranges

Unlike currencies are kept in separate groups and are never combined.

## Deployment

For a complete free-tier deployment guide, see [DEPLOYMENT.md](./DEPLOYMENT.md).

The documented stack uses:

- Vercel for the Next.js application
- Supabase Postgres for the database
- Supabase Storage for private receipts
- Resend SMTP for password reset email

Production builds run:

```bash
npm run vercel-build
```

This generates the Prisma client, applies committed migrations, and creates a Next.js production build:

```text
prisma generate && prisma migrate deploy && next build --webpack
```

Before deploying, verify:

- `DATABASE_URL` and any required direct migration URL are set.
- `BETTER_AUTH_SECRET` is at least 32 characters and is not a placeholder.
- `BETTER_AUTH_URL` matches the public production URL.
- SMTP variables are configured.
- Supabase receipt storage variables are configured.
- Supabase's private `receipts` bucket exists.

## Project Structure

```text
src/
  app/
    api/
      auth/                 Better Auth API route
      dashboard/            CSV export
      jobs/                 Recurring transaction job
      receipts/             Authorized receipt download
    dashboard/              Protected application pages
    sign-in/                Authentication page
    sign-up/                Registration page
    forgot-password/        Password reset request
    reset-password/         Password reset completion
  components/
    forms/                  Shared form controls
    sidebar.tsx             Dashboard navigation
  features/
    accounts/               Account forms, actions, and queries
    auth/                   Authentication UI
    categories/             Category forms, actions, and queries
    dashboard/              Report queries and chart components
    receipts/               Receipt upload and download UI
    recurring/              Recurring rule forms and actions
    transactions/           Transaction forms, actions, and queries
  lib/
    auth.ts                 Better Auth configuration
    auth-session.ts         Server session and role helpers
    prisma.ts               Shared Prisma client
    money/                  Minor-unit formatting
    dates/                  Calendar and recurrence helpers
  server/
    email/                  Email adapters
    jobs/                   Background processing
    storage/                Local and Supabase receipt storage

prisma/
  migrations/               Committed database migrations
  schema.prisma             Prisma data model
```

## Product Blueprint

The staged implementation plan and feature exit criteria are documented in [blueprint.md](./blueprint.md).
