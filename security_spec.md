# LUXORA Security Specification

## Authentication
- Better Auth owns email/password user identities, password hashes, sessions and verification records in Neon PostgreSQL.
- The browser must use same-origin Better Auth endpoints; no Firebase client SDK or client-side database credentials are permitted.
- Sessions are validated on the server for every private API operation.
- The Better Auth secret and Neon connection string must remain server-side.

## Authorization
- Ordinary guests may read the public menu, active promotions, public feedback and anonymized seating availability.
- Guests may read and modify only their own profile, orders and reservations.
- Administrator access is granted only by the server-side `luxora_admins` registry.
- Administrator grants are made explicitly by the database owner in Neon after confirming the registered account; do not auto-promote based on an unverified email address.
- Never trust a client-supplied role, user ID, order total, menu price or reservation capacity.

## Orders
- The server resolves every dish ID against the canonical menu and calculates all prices, fees, tax and discounts.
- The server writes the order and its line items in one PostgreSQL transaction.
- Order status changes require administrator authorization.
- Payment processing must not be enabled until a payment provider integration verifies server-side payment state.

## Reservations
- Reservation creation uses a PostgreSQL transaction and an advisory lock for the selected date, time and seating zone.
- Capacity is checked while holding the lock to prevent concurrent overbooking.
- Guests may cancel only their own pending or confirmed reservations; other status changes require administrator authorization.
- The public floor-map endpoint returns anonymous occupancy metadata only, never names, email addresses or phone numbers.

## Data integrity
- PostgreSQL constraints validate enum values, ratings, quantities and non-negative LKR totals.
- User-owned records reference Better Auth user IDs and cascade on account deletion.
- Application data is accessed through parameterized SQL queries in the Express server.
- Production migrations must be versioned in `database/migrations/` and reviewed before application.

## Deployment
- Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `GEMINI_API_KEY` as Vercel environment variables with the correct targets.
- Use a pooled Neon connection string for serverless workloads and keep the database role least-privileged.
- LUXORA starts with fresh Neon application data; historical Firebase records are not imported, and the former Firebase project and its data remain untouched.
- Run tests, typecheck, production build, email/password sign-up and sign-in, ownership checks and concurrent reservation tests before promoting the release.
