# Deployment checklist

The repository is prepared for a separate frontend and persistent Node.js API. No production resources are provisioned by this repository.

## 1. Frontend — Cloudflare Pages

Create a Pages project from this repository:

- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `VITE_API_URL=https://api.khushiseo.in`
- Custom domain: `demo.khushiseo.in`

After adding the domain in Cloudflare Pages, follow the DNS instructions shown in the Cloudflare dashboard. Do not change the existing `khushiseo.in` root website or its current deployment.

## 2. API — persistent Node.js hosting

Use a host that supports a continuously running Node.js service and environment variables.

- Repository: `pulikaruna/Hospitality-CRM-dashboard`
- Service root directory: `server`
- Runtime: Node.js 22 or a compatible current LTS
- Install/build command: `npm install`
- Start command: `npm start`
- Custom API domain: `api.khushiseo.in`

Configure these environment variables in the hosting provider's secret manager:

- `NODE_ENV=production`
- `PORT` (use the provider's assigned port)
- `DATABASE_URL` (private PostgreSQL connection string)
- `DATABASE_SSL=true` when required by the database provider
- `JWT_SECRET` (unique random secret, at least 32 characters)
- `JWT_EXPIRES_IN=8h`
- `CORS_ORIGINS=https://demo.khushiseo.in`
- `OWNER_TENANT_NAME`, `OWNER_TENANT_SLUG`, `OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD` for the one-time owner bootstrap

Do not put secrets in GitHub files or browser environment variables. Never use a production password in a demo screenshot.

## 3. PostgreSQL setup

1. Provision a PostgreSQL database.
2. Apply `server/schema.sql` to that database.
3. Configure the API's `DATABASE_URL`.
4. Run `npm run seed-owner` once from the API service environment with the owner bootstrap variables set.
5. Remove or rotate the one-time owner bootstrap password after confirming login.

## 4. Smoke tests

- Open `https://api.khushiseo.in/api/health`; expect a JSON status of `ok`.
- Open `https://demo.khushiseo.in`.
- Use the **Connect live workspace** form with the tenant slug and owner credentials.
- Create a test lead, booking, customer, supplier, property, package and invoice.
- Confirm records remain after signing out and signing in again.
- Confirm one tenant cannot see another tenant's records.

## 5. Before public customer onboarding

Complete a security review, role-specific authorization, audit logs, tenant onboarding and suspension, password reset/invitation flows, backups and restore drills, monitoring, alerting, rate limits, data retention and privacy terms. The current implementation is an MVP foundation and must not be treated as production-certified.
