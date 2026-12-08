# LUXORA — Luxury Dining, Reimagined

**An Extraordinary Taste of Luxury.**

LUXORA is a premium digital dining experience for a five-star restaurant in Colombo, Sri Lanka. It brings an editorial-style international menu, intelligent dining assistance, guest ordering, table reservations, and restaurant operations into one responsive web application.

> Built with a Sri Lankan hospitality context: local menu selections, LKR pricing, and English, Sinhala, and Tamil guest experiences.

## Highlights

- **Luxury guest experience** — refined editorial styling, responsive layouts, light/dark themes, and motion-aware transitions.
- **International menu** — browse cuisines, menu categories, dish details, dietary tags, allergen information, and availability.
- **AI dining concierge** — Gemini-powered recommendations with a deterministic fallback when the AI service is unavailable.
- **AI sommelier** — dish pairing suggestions with zero-proof alternatives.
- **Ordering workflow** — cart, validated server-side totals, promotions, order status tracking, and PDF invoices.
- **Reservations** — guest booking requests, seating preferences, and floor-occupancy records.
- **Restaurant operations** — admin dashboard for menu, promotions, staff, orders, and reservations.
- **Guest preferences** — language, currency, dietary preferences, favorites, and recently viewed dishes.
- **Accessibility and mobile polish** — reduced-motion support, keyboard-friendly controls, safe-area spacing, and optional haptic feedback.

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4 |
| Motion & charts | Framer Motion, D3 |
| Backend | Node.js, Express, TypeScript, tsx |
| AI | Google Gemini via `@google/genai` |
| Authentication & data | Better Auth, Neon PostgreSQL |
| Documents | jsPDF |

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+
- npm (or Bun, if you prefer the included `bun.lock`)
- A Neon PostgreSQL project for application data and Better Auth
- A Gemini API key for live AI concierge and sommelier responses

### Install

```bash
git clone https://github.com/dionstacey03-dev/LUXORA.git
cd LUXORA
npm install
```

### Configure environment

Copy the example environment file:

**PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `GEMINI_API_KEY` in `.env`. Keep all secrets server-side and out of Git. Apply `database/migrations/0001_neon_application_schema.sql` followed by `database/migrations/0002_better_auth.sql`.

### Run locally

```bash
npm run dev
```

The Express server serves the Vite app in development and exposes the API endpoints. The default port is **3000**.

## Available scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Express + Vite development server |
| `npm run start` | Start the server with Node.js |
| `npm run build` | Create the production frontend build |
| `npm run preview` | Preview the Vite production build |
| `npm run lint` | Run TypeScript type-checking |
| `npm run clean` | Remove generated build output |

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| ALL | `/api/auth/*` | Better Auth email/password registration, sign-in, sign-out and session endpoints |
| GET | `/api/health` | Service health check |
| GET | `/api/data/bootstrap` | Public menu overrides, promotions, and feedback |
| GET / PATCH | `/api/profile` | Read/update the signed-in guest profile |
| GET / POST | `/api/orders` | Read own orders / create a server-priced order |
| PATCH | `/api/orders/:id/status` | Administrator order status update |
| GET / POST | `/api/reservations` | Read own reservations / request a reservation |
| GET | `/api/reservations/occupancy` | Anonymous seating availability for the floor plan |
| PATCH | `/api/reservations/:id/status` | Cancel own reservation or update as administrator |
| POST | `/api/feedback` | Submit authenticated guest feedback |
| PUT / DELETE | `/api/admin/*` | Protected menu, promotion, and staff management |
| POST | `/api/orders/calculate` | Validate menu items and calculate LKR order totals |
| POST | `/api/concierge` | Generate menu recommendations |
| POST | `/api/concierge/sommelier` | Generate dish pairing suggestions |

## Neon and Better Auth setup

1. Create a Neon project and copy its pooled PostgreSQL connection string into `DATABASE_URL`.
2. Set a unique `BETTER_AUTH_SECRET` and the canonical `BETTER_AUTH_URL`.
3. Apply `database/migrations/0001_neon_application_schema.sql` and `database/migrations/0002_better_auth.sql` to your Neon database. The LUXORA Neon project has both schemas provisioned.
4. Register the account that should become the first administrator through the LUXORA sign-up form.
5. Grant administrator access manually in the Neon SQL Editor only after confirming the account belongs to you. Replace the email below with the account's exact email:
   ```sql
   INSERT INTO luxora_admins (user_id, granted_by)
   SELECT id, id FROM "user" WHERE lower(email) = lower('admin@example.com')
   ON CONFLICT (user_id) DO NOTHING;
   ```
   The API never grants admin access from a browser-supplied role or an unverified email claim.
6. Guests can create accounts with an email address and a password of 8–128 characters. Better Auth stores password hashes and manages sessions in Neon PostgreSQL.

The LUXORA cutover uses a fresh Neon data store. Historical Firebase users, orders, reservations, and feedback are not imported; the existing Firebase project and its data remain untouched.

## Deployment notes

LUXORA uses a shared Express application for its API and a Vite-built static frontend.

- **Vercel:** the frontend is served by the Vite integration, while `api/[...path].ts` exports the Express app as a serverless function for `/api/*` requests. Set `GEMINI_API_KEY` in the Vercel project's server-side Production and Preview environment variables to enable live AI responses.
- **Traditional Node.js host:** run `npm run build`, set `NODE_ENV=production`, configure `PORT`, and run `npm start`. The Express process serves both the built frontend and API.

The API smoke tests run in CI against the exported Express handler.

## Security notes

- Never commit `.env` or real Gemini API keys.
- Keep Gemini calls on the server; do not expose the secret in browser code.
- All database access goes through the server API; validate session ownership and admin grants on every protected route.
- Keep `DATABASE_URL` and `BETTER_AUTH_SECRET` server-only.
- Treat client-submitted catalog data as untrusted; authoritative prices and availability must come from server-controlled data.
- Restrict admin access through trusted claims or a securely bootstrapped role registry.

## Project structure

```text
LUXORA/
├── src/
│   ├── components/     # Guest, menu, ordering, reservation and admin UI
│   ├── context/        # Application state and API synchronization
│   ├── data/           # Menu catalog, images and dietary options
│   ├── lib/            # Authentication, motion, haptics and PDF helpers
│   └── types/          # Shared TypeScript domain types
├── server.ts           # Express API and production server
├── database/migrations/ # Neon application and Better Auth schemas
└── vite.config.ts
```

## Status

The application code now uses Better Auth and Neon; Firebase SDK references and Firestore configuration/rules have been removed from this branch. Production readiness still depends on explicitly granting the first administrator in Neon, verifying email/password registration and sign-in against Neon, and completing authenticated order/reservation end-to-end tests.

---

Made with care for an elevated dining experience.

**Repository:** https://github.com/dionstacey03-dev/LUXORA
