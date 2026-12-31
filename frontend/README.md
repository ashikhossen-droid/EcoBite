# EcoBite Frontend

**Save Food. Save Money. Save the Planet.**

EcoBite is a smart surplus food marketplace and dynamic pricing platform built with React, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, React Hot Toast, and Vitest.

---

## Setup

1. Navigate to `frontend/`:
   ```bash
   cd frontend
   ```
2. Copy `.env.example` to `.env` if needed (`.env` is preconfigured for local mock mode):
   ```bash
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Other available scripts:
   - `npm run lint` — Run ESLint (`strictTypeChecked`, zero `any`)
   - `npm run test` — Run Vitest unit tests
   - `npm run build` — Type-check (`tsc -b`) and build `dist/`
   - `npm run preview` — Preview the production build locally

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:4000/api/v1` | Base URL for the EcoBite REST API |
| `VITE_USE_MOCK` | `true` | Set to `true` for local `localStorage` mock API, or `false` to call the live backend (`../backend/`) via `backendAdapter.ts` |

> **Security Note:** Never place secrets or private API keys in `VITE_` variables—anything prefixed with `VITE_` is embedded into the client bundle. Auth tokens are stored in `localStorage` (`ecobite_auth_token`) for session persistence across refreshes; ensure strict Content Security Policy (CSP) headers in production to mitigate XSS risk.

API contract documentation is available in [`API_CONTRACT.md`](./API_CONTRACT.md).

---

## Demo Accounts (Mock Mode)

All seeded demo accounts use password **`Password123`**:

| Role | Email | Area | Verification Status |
|---|---|---|---|
| `CUSTOMER` | `customer@ecobite.bd` | Dhanmondi | Verified (Active) |
| `RESTAURANT` | `restaurant@ecobite.bd` | Dhanmondi | Verified |
| `RESTAURANT` | `pending.restaurant@ecobite.bd` | Mirpur | Pending Verification |
| `NGO` | `ngo@ecobite.bd` | Dhanmondi | Verified |
| `NGO` | `pending.ngo@ecobite.bd` | Mirpur | Pending Verification |
| `ADMIN` | `admin@ecobite.bd` | Gulshan | Verified |

---

## Demo Script

1. **Reset Demo Data:** Click **Reset demo data** in the top navigation bar (mock mode only) to start from a clean 54-item catalog (9 listings per category across all 6 categories with local food images in `public/images/foods/`).
2. **Browse & Filter (Public):** Open `/` (Home), click any neighborhood pill or category card, or open `/marketplace` to filter by Category chips, Area, Search, Sort, and pagination; open `/foods/:id` to inspect the 5-tier Dynamic Pricing Schedule and pickup steps.
3. **Reserve as Customer:** Sign in via Demo Login (`Customer`), reserve a meal on `/foods/:id`, note the generated 6-digit pickup code on `/customer`, and optionally test **Cancel Order** to confirm stock restoration.
4. **Verify Pickup & Donate as Restaurant:** Sign in as `Restaurant (Verified)` (`/restaurant`), enter the customer's 6-digit code in **Verify Customer Pickup Code** to complete the order and update revenue, add a listing with **Demo Mode: +5 min closing**, and create a surplus food donation.
5. **Accept & Receive as NGO:** Sign in as `NGO (Verified)` (`/ngo`), accept the area donation under **Available**, then confirm collection under **Accepted** (`Confirm Food Received`).
6. **Govern Platform as Admin:** Sign in as `Admin` (`/admin`), approve pending accounts under **Pending Verifications**, manage user statuses under **Users**, and audit **Orders**, **Donations**, and **Pricing Logs**.

---

## Known Limitations

- **Mock Mode Persistence:** When `VITE_USE_MOCK=true`, state is stored locally in `localStorage` (`ecobite_mock_db_v1`) per browser.
- **Client-Side Guards & Pricing:** Frontend route guards and mock dynamic pricing calculations are for UX only. The real backend must enforce authentication, role authorization, authoritative dynamic prices, stock locking, and pickup code verification.
- **Image Fallbacks:** Food images that fail to load or have no URL fall back to an inline local SVG placeholder.
