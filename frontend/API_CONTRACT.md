# EcoBite API Contract (Live Backend Base: `http://localhost:4000/api/v1`)

Dates and times use ISO 8601 UTC strings; the frontend displays them in `Asia/Dhaka`.
Success responses return `{ "data": ..., "meta": { "serverTime": string, ... } }`.
Errors return `{ "error": { "code": string, "message": string, "fields"?: object } }`.
Frontend adapter (`src/services/backendAdapter.ts`) translates seamlessly between UI models (`CUSTOMER`/`RESTAURANT`/`NGO`/`ADMIN`) and backend schema (`customer`/`shop`/`charity`/`admin`) when `VITE_USE_MOCK=false`.

| Method | Endpoint | Use |
|---|---|---|
| POST | `/auth/register` | Register (`customer`, `shop`, `charity`) |
| POST | `/auth/login` | Login, returns JWT + user |
| POST | `/auth/verify-email` | Verify 6-digit email OTP |
| POST | `/auth/resend-otp` | Resend 6-digit OTP (60s cooldown) |
| GET, PATCH | `/auth/me` | Restore or update profile |
| GET | `/areas` | List active Dhaka areas |
| GET | `/items` | List active listings (`q`, `area`/`areaId`, `category`, `surpriseBag`, `sort=ending\|price\|discount`, `page`, `limit`) |
| GET | `/items/:id` | Item details + live pricing schedule |
| GET | `/impact` | Home page public impact numbers |
| POST | `/reservations` | Reserve (`itemId`, `qty`, `expectedPrice`) |
| GET | `/reservations/mine` | Customer reservations (with active `pickupCode`) |
| GET | `/reservations/:id/pickup-code` | Fetch decrypted 6-char pickup code |
| POST | `/reservations/:id/cancel` | Cancel reservation & restore stock |
| GET | `/shop/summary`, `/shop/profile`, `/shop/insights` | Shop KPIs, profile, waste insights |
| GET, POST | `/shop/items` | Shop food listings |
| PATCH, DELETE | `/shop/items/:id` | Edit or soft-delete listing |
| GET | `/shop/reservations` | Received customer reservations |
| POST | `/shop/pickup/verify`, `/shop/pickup/confirm` | Two-step 6-char pickup code verification & cash confirmation |
| GET, POST | `/shop/donations` | List or manually offer surplus food donation |
| POST | `/shop/donations/:id/collected` | Mark accepted donation collected |
| GET | `/charity/donations`, `/charity/history` | Pending/accepted offers & history |
| POST | `/charity/donations/:id/accept`, `/reject`, `/collected` | NGO accept, reject, or confirm receipt |
| GET | `/admin/stats`, `/admin/pending`, `/admin/users` | Platform stats, pending approvals, users |
| GET | `/admin/reservations`, `/admin/donations`, `/admin/pricing-logs` | Audit logs |
| PATCH | `/admin/shops/:id`, `/admin/charities/:id`, `/admin/users/:id` | Approve or suspend accounts |
