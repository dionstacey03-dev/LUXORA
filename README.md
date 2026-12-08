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

Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GEMINI_API_KEY` in `.env`. Keep all secrets server-side and out of Git. Apply `database/migrations/0001_neon_application_schema.sql` followed by `database/migrations/0002_better_auth.sql`.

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
| ALL | `/api/auth/*` | Better Auth session and Google OAuth endpoints |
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
3. Configure a Google OAuth Web Client and add `/api/auth/callback/google` to its authorized redirect URIs.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as server-only environment variables.
5. Apply `database/migrations/0001_neon_application_schema.sql` and `database/migrations/0002_better_auth.sql` to your Neon database. The initial LUXORA Neon project has both schemas provisioned.
6. Add the Google OAuth client ID and secret to server-side environment variables. Authorized redirect URI: `https://YOUR_DOMAIN/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google` locally).
7. Set `LUXORA_ADMIN_EMAILS` to the exact Google account email that should own the first admin role. After the first successful sign-in, the server grants admin access only if the registry is empty and the email matches this allowlist. Never accept admin role assignments from the browser.

The existing Firebase project has not been deleted or modified. Export and verify any historic Firebase user/order/reservation records before retiring that project. This migration branch is not production-approved until Google OAuth and end-to-end flows are verified.

## Deployment notes

LUXORA uses a shared Express application for its API and a Vite-built static frontend.

- **Vercel:** the frontend is served by the Vite integration, while `api/[...path].ts` exports the Express app as a serverless function for `/api/*` requests. Set `GEMINI_API_KEY` in the Vercel project's server-side Production and Preview environment variables to enable live AI responses.
- **Traditional Node.js host:** run `npm run build`, set `NODE_ENV=production`, configure `PORT`, and run `npm start`. The Express process serves both the built frontend and API.

The API smoke tests run in CI against the exported Express handler.

## Security notes

- Never commit `.env` or real Gemini API keys.
- Keep Gemini calls on the server; do not expose the secret in browser code.
- All database access goes through the server API; validate session ownership and admin grants on every protected route.
- Keep `DATABASE_URL`, `BETTER_AUTH_SECRET`, and Google OAuth credentials server-only.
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

The application code now uses Better Auth and Neon; Firebase SDK references and Firestore configuration/rules have been removed from this branch. Production readiness still depends on configuring Google OAuth and the initial admin email, migrating any historic Firebase records that must be retained, verifying live Neon connectivity, and completing authenticated order/reservation end-to-end tests.

---

Made with care for an elevated dining experience.

**Repository:** https://github.com/dionstacey03-dev/LUXORA
