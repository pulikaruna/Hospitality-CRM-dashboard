# Free-tier deployment: Hospitality360

This project uses Cloudflare's free developer-platform allowances for the demo/MVP. No paid Render service or managed PostgreSQL instance is required. Free usage is capped and may stop serving requests when a quota is exceeded.

## Architecture

- Frontend: Cloudflare Pages at `demo.khushiseo.in`
- API: Cloudflare Worker at `api.khushiseo.in`
- Database: Cloudflare D1 (SQLite-compatible)
- File storage: Cloudflare R2 (optional; use only within the free allowance)

The `server/` folder is the earlier Express/PostgreSQL prototype. The Cloudflare deployment uses `worker/` and its D1 migration files.

## 1. Create the D1 database

In the Cloudflare dashboard:

1. Open **Workers & Pages → D1 SQL Database**.
2. Create a database named `hospitality360-db`.
3. Copy its database ID.
4. In the GitHub repository settings, add this Actions secret:
   - `CLOUDFLARE_D1_DATABASE_ID` = the D1 database ID.

## 2. Create a Cloudflare API token for deployment

Create a scoped API token with the minimum permissions needed for this deployment:

- Account: Workers Scripts — Edit
- Account: D1 — Edit
- Zone: Workers Routes — Edit for `khushiseo.in`
- Zone: Zone — Read for `khushiseo.in`

Add these GitHub Actions repository secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`

Do not put these values in source files or commit them.

## 3. Deploy the API and apply its database migration

1. Open the repository's **Actions** tab.
2. Select **Deploy Hospitality360 API to Cloudflare**.
3. Select **Run workflow** on branch `main`.
4. Wait for the D1 migration and Worker deployment steps to finish.

The Worker route is configured for `api.khushiseo.in/*`. The domain must be active in the same Cloudflare account/zone.

## 4. Add Worker secrets

In Cloudflare dashboard, open **Workers & Pages → hospitality360-api → Settings → Variables and Secrets**. Add:

- `JWT_SECRET`: a cryptographically random secret of at least 32 characters.
- `BOOTSTRAP_SECRET`: a separate one-time random secret.

The non-secret CORS variable is configured as `https://demo.khushiseo.in`.

## 5. Create the first demo workspace owner

Send one POST request to:

`https://api.khushiseo.in/api/setup/bootstrap`

Include header `x-bootstrap-secret: YOUR_BOOTSTRAP_SECRET` and JSON body:

```json
{
  "tenantName": "Hospitality360 Demo",
  "tenantSlug": "demo-hospitality",
  "name": "Workspace Owner",
  "email": "YOUR_LOGIN_EMAIL",
  "password": "CHOOSE_A_UNIQUE_PASSWORD_AT_LEAST_12_CHARACTERS"
}
```

The bootstrap endpoint only works while the users table is empty. After it succeeds, delete the `BOOTSTRAP_SECRET` Worker secret immediately. Keep `JWT_SECRET`.

Login in the app using workspace slug `demo-hospitality`, the email and password you chose.

## 6. Deploy the frontend to Cloudflare Pages

1. Open **Workers & Pages → Create → Pages → Connect to Git**.
2. Select `pulikaruna/Hospitality-CRM-dashboard`, branch `main`.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Build output directory: `dist`.
6. Add build environment variable `VITE_API_URL=https://api.khushiseo.in`.
7. Deploy, then add custom domain `demo.khushiseo.in` in the Pages project.

Do not change the root `khushiseo.in` website or its existing DNS records.

## 7. Smoke test

- `GET https://api.khushiseo.in/api/health` returns `{"status":"ok",...}`.
- Open `https://demo.khushiseo.in`.
- Connect using the owner credentials created above.
- Add a lead, booking, customer, supplier, property, package and invoice.
- Refresh and sign in again; confirm records persist.
- Verify records from a second tenant are never visible in the first tenant.

## Free-plan limits and operational cautions

Current published Cloudflare free allowances include 100,000 Worker requests per day, 10 ms CPU per Worker invocation, D1 5 million rows read and 100,000 rows written per day with 5 GB total D1 storage, and R2 10 GB-month Standard storage plus monthly operation allowances. Cloudflare Pages currently allows up to 500 builds per month. Limits can change; check the official pricing and limits pages before launch.

When a free quota is exceeded, requests or writes may be rejected until the allowance resets. This is suitable for a prototype and controlled demo, not a promise of uninterrupted production service. Set usage alerts and maintain database exports/backups. Before real customer onboarding, complete role-based authorization, password reset/invitations, audit logs, tenant lifecycle administration, backups and restore drills, privacy/legal review, monitoring, and security testing.
