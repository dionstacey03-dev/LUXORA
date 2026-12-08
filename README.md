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

Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GEMINI_API_KEY` in `.env`. Keep all secrets server-side and out of Git. The Neon schema foundation is in `database/migrations/0001_neon_application_schema.sql`.

### Run locally

```bash
npm run dev
``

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
| GET | `/api/health` | Service health check |
| POST | `/api/orders/calculate` | Validate menu items and calculate LKR order totals |
| POST | `/api/concierge` | Generate menu recommendations |
| POST | `/api/concierge/sommelier` | Generate dish pairing suggestions |

## Neon and Better Auth setup (migration in progress)

1. Create a Neon project and copy its pooled PostgreSQL connection string into `DATABASE_URL`.
2. Set a unique `BETTER_AUTH_SECRET` and the canonical `BETTER_AUTH_URL`.
3. Configure a Google OAuth Web Client and add `/api/auth/callback/google` to its authorized redirect URIs.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as server-only environment variables.
5. Apply the application schema in `database/migrations/0001_neon_application_schema.sql` (the initial schema has been provisioned in the connected Neon project).
6. Run Better Auth's schema migration after installing dependencies.
7. Provision the first admin through a secure server-side process. Never accept admin role assignments from the browser.

The Firebase client and Firestore workflows still need to be removed from the application code before this migration is considered complete. Do not disable or delete the existing Firebase project until user data has been exported, imported, and verified.

## Deployment notes

LUXORA uses a shared Express application for its API and a Vite-built static frontend.

- **Vercel:** the frontend is served by the Vite integration, while `api/[...path].ts` exports the Express app as a serverless function for `/api/*` requests. Set `GEMINI_API_KEY` in the Vercel project's server-side Production and Preview environment variables to enable live AI responses.
- **Traditional Node.js host:** run `npm run build`, set `NODE_ENV=production`, configure `PORT`, and run `npm start`. The Express process serves both the built frontend and API.

The API smoke tests run in CI against the exported Express handler.

## Security notes

- Never commit `.env` or real Gemini API keys.
- Keep Gemini calls on the server; do not expose the secret in browser code.
- Review Firestore rules against the deployed Firebase project and test them with the emulator.
- Treat client-submitted catalog data as untrusted; authoritative prices and availability must come from server-controlled data.
- Restrict admin access through trusted claims or a securely bootstrapped role registry.

## Project structure

```text
LUXORA/
├── src/
│   ├── components/     # Guest, menu, ordering, reservation and admin UI
│   ├── context/        # Application state and Firebase workflows
│   ├── data/           # Menu catalog, images and dietary options
│   ├── lib/            # Firebase, motion, haptics and PDF helpers
│   └── types/          # Shared TypeScript domain types
├── server.ts           # Express API and production server
├── firestore.rules     # Firestore access controls
├── security_spec.md    # Security requirements
└── vite.config.ts
```

## Status

The repository contains the initial application implementation. Production readiness still depends on validating Firebase project ownership/configuration, executing Firestore emulator tests, confirming Gemini model availability and completing a real deployment smoke test.

---

Made with care for an elevated dining experience.

**Repository:** https://github.com/dionstacey03-dev/LUXORA
