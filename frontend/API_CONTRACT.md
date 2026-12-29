# EcoBite API Contract (Base: `/api/v1`)

Dates and times use ISO 8601 UTC strings; the frontend displays them in `Asia/Dhaka`.
Errors return `{ "message": string, "errors"?: object }`.

| Method | Endpoint | Use |
|---|---|---|
| POST | `/auth/register` | Register (`CUSTOMER`, `RESTAURANT`, `NGO`) |
| POST | `/auth/login` | Login, returns token and user |
| GET | `/auth/me` | Restore session |
| GET | `/foods` | List (`area`, `category`, `search`, `sort`) |
| GET | `/foods/:id` | Details |
| POST | `/orders` | Reserve (`food_id`, `quantity`, `expected_unit_price`) |
| GET | `/orders/my` | Customer orders |
| PATCH | `/orders/:id/cancel` | Cancel |
| GET | `/restaurant/stats` | KPIs |
| GET, POST | `/restaurant/foods` | List, add |
| PUT, DELETE | `/restaurant/foods/:id` | Edit, delete |
| GET | `/restaurant/orders` | Received orders |
| POST | `/restaurant/pickup/verify` | Complete with 6-digit code |
| GET, POST | `/restaurant/donations` | List, create |
| GET | `/ngo/donations` | Available, accepted, history (`status`) |
| PATCH | `/ngo/donations/:id/accept` | Accept |
| PATCH | `/ngo/donations/:id/reject` | Reject |
| PATCH | `/ngo/donations/:id/receive` | Confirm received |
| GET | `/ngo/stats` | Impact summary |
| GET | `/admin/stats` | Platform stats |
| GET | `/admin/verifications` | Pending list |
| PATCH | `/admin/verifications/:userId` | Verify |
| GET | `/admin/users` | Users |
| PATCH | `/admin/users/:id/status` | Activate or suspend |
| GET | `/admin/orders` | Viewers |
| GET | `/admin/donations` | Viewers |
| GET | `/admin/pricing-logs` | Viewers |
| GET | `/stats/public` | Home page impact numbers |
