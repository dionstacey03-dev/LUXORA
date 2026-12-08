# LUXORA Security Specification

## Authentication
- Better Auth owns user identities, OAuth accounts, sessions and verification records in Neon PostgreSQL.
- The browser must use same-origin Better Auth endpoints; no Firebase client SDK or client-side database credentials are permitted.
- Sessions are validated on the server for every private API operation.
- Google OAuth secrets, the Better Auth secret and the Neon connection string must remain server-side.

## Authorization
- Ordinary guests may read the public menu, active promotions, public feedback and anonymized seating availability.
- Guests may read and modify only their own profile, orders and reservations.
- Administrator access is granted only by the server-side `luxora_admins` registry.
- The first administrator may be bootstrapped only when the registry is empty and the signed-in email matches `LUXORA_ADMIN_EMAILS`.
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
- Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `LUXORA_ADMIN_EMAILS` and `GEMINI_API_KEY` as Vercel environment variables with the correct targets.
- Use a pooled Neon connection string for serverless workloads and keep the database role least-privileged.
- Do not delete the former Firebase project or its data until any required records have been exported, imported and reconciled.
- Run tests, typecheck, production build, OAuth sign-in, ownership checks and concurrent reservation tests before promoting the release.
