# Hospitality360 CRM

A multi-tenant hospitality CRM foundation for hotels, DMCs, tour operators and travel agencies.

## Current status

- React + Vite responsive dashboard.
- Interactive CRM registers for leads, bookings, customers, suppliers, properties, packages and invoices.
- Hotel PMS workspace for reservations, room inventory, housekeeping, travel agents, corporate accounts and payments.
- Reservation sources include direct, walk-in, B2B agent, Booking.com, Expedia and corporate bookings.
- Demo records are stored in the current browser's local storage; they are not shared across users.
- Live hotel PMS records use tenant-scoped Cloudflare D1 API resources after migration `0002_hotel_pms.sql` is applied.
- Express API foundation with JWT authentication, tenant-scoped reads/writes and PostgreSQL schema.
- Owner bootstrap script for creating the first workspace owner.

## Frontend

Set `VITE_API_URL` in a local `.env` file (see `.env.example`). The demo can be used without a live API; select **Connect live workspace** to authenticate against the configured API.

The live frontend connects leads, bookings, customers, suppliers, properties, packages and invoices to the authenticated API. The overview KPI figures and activity feed remain illustrative demo content.

```bash
npm install
npm run dev
npm run build
```

## API setup

1. Create a PostgreSQL database.
2. Copy `server/.env.example` to `server/.env` and set real values. Use a unique JWT secret of at least 32 random characters.
3. Install API dependencies and apply the schema:

```bash
cd server
npm install
psql "$DATABASE_URL" -f schema.sql
```

4. Set the owner/workspace variables in `server/.env`, then bootstrap the first owner:

```bash
npm run seed-owner
npm run start
```

The API starts on port 4000 by default. Check `GET /api/health`.

## Authentication

Login: `POST /api/auth/login`

```json
{
  "tenant": "demo-hospitality",
  "email": "owner@example.com",
  "password": "your-password"
}
```

Send the returned token as `Authorization: Bearer <token>` for authenticated API requests. Available initial endpoints:

- `GET /api/auth/me`
- `GET /api/customers` and `POST /api/customers`
- `GET /api/leads` and `POST /api/leads`
- `GET /api/bookings` and `POST /api/bookings`

All API record queries scope to the tenant ID in the verified JWT. The API does not accept tenant IDs from client request bodies.

## Important deployment notes

This is a development foundation, not a production-ready SaaS release. Before connecting real customers or deploying publicly, complete automated tests, API/frontend integration, role-based authorization, audit logging, password reset and invitation flows, tenant provisioning, backup/restore, monitoring, production secrets, TLS, database migrations and security review.

Do not commit `server/.env`, database credentials, JWT secrets or real customer data. Keep this demo separate from existing KhushiSEO and CityOneTours repositories.
