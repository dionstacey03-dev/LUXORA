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
| Authentication & data | Firebase Authentication, Cloud Firestore |
| Documents | jsPDF |

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+
- npm (or Bun, if you prefer the included `bun.lock`)
- A Firebase project for authentication and Firestore features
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

Set `GEMINI_API_KEY` in `.env` for live AI features. Keep real secrets out of Git. The Firebase client configuration currently lives in `firebase-applet-config.json`; use a project you control and apply the Firestore rules before enabling production writes.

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

## Firebase setup

1. Create or select a Firebase project.
2. Enable the authentication providers used by the application.
3. Configure the Firestore database and its database ID.
4. Review `firestore.rules` and deploy the rules to the matching Firebase project.
5. Create the first trusted admin record through a secure owner-controlled provisioning process before using the admin dashboard. Do not restore client-side email-based admin bypasses.

The repository includes `firestore.rules.test.ts` as adversarial test-case documentation and `security_spec.md` for security invariants. Run the Firebase Emulator Suite to execute rules tests before production deployment.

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
