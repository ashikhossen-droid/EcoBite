# EcoBite

**Save Food. Save Money. Save the Planet.**

Smart Surplus Food Marketplace & Dynamic Pricing Platform.

---

## Repository Structure

- `frontend/` — React + TypeScript + Vite + Tailwind CSS v4 application (see [`frontend/README.md`](./frontend/README.md) and [`frontend/API_CONTRACT.md`](./frontend/API_CONTRACT.md))
- `backend/` — EcoBite REST API (`/api/v1`) built by the backend partner

---

## Team Collaboration Workflow (Git & GitHub)

1. **First-time clone (for team members with Collaborator access):**
   ```bash
   git clone https://github.com/its-ashik/EcoBite.git
   cd EcoBite
   ```
2. **Start of every work session (pull latest changes):**
   ```bash
   git pull origin main
   ```
3. **Keep work cleanly separated:**
   - Frontend changes go inside `frontend/`
   - Backend changes go inside `backend/`
4. **Push changes cleanly:**
   ```bash
   git checkout -b feat/your-feature-name
   git add .
   git commit -m "Describe your change"
   git push -u origin feat/your-feature-name
   ```
   Then open a **Pull Request** on GitHub and merge into `main` (or push directly to `main` if agreed).
5. **Syncing a personal Fork (if you maintain a fork on your own GitHub):**
   - Open your fork on GitHub and click **Sync fork -> Update branch** to pull the latest `frontend/` and `backend/` commits into your own profile repository.

---

## Connecting Frontend & Backend Locally

1. Run the backend services (`packages/db`, `pricing`, `api`, `worker`) inside `backend/` on `http://localhost:4000` exposing `/api/v1` endpoints (see [`backend/README.md`](./backend/README.md) and [`frontend/API_CONTRACT.md`](./frontend/API_CONTRACT.md)) with `CORS_ORIGIN=http://localhost:5173`.
2. In `frontend/.env`, switch off mock mode:
   ```env
   VITE_API_URL=http://localhost:4000/api/v1
   VITE_USE_MOCK=false
   ```
3. Start the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
