# EcoBite Backend

This directory holds the **EcoBite REST API** (`/api/v1`) built by the backend collaborator (`yasinmycontact`) together with `its-ashik`.

## API Contract & Frontend Integration

- Follow every endpoint, request payload, response envelope, and role rule documented in [`../frontend/API_CONTRACT.md`](../frontend/API_CONTRACT.md).
- Default local base URL expected by the frontend: `http://localhost:5000/api/v1`
- Enable CORS for the local frontend dev server origin: `http://localhost:5173`

## Git & Security Notes

- Keep all backend source files inside this `backend/` folder so frontend (`../frontend/`) and backend stay cleanly separated.
- **Never commit `.env` or `node_modules/`** — they are ignored by the root [`.gitignore`](../.gitignore). Provide a `.env.example` template instead.
- Pull latest changes before starting work:
  ```bash
  git pull origin main
  ```
