# MedicalStore Backend API (UP FSDA 2026 Compliance)

Production-ready modular monolith backend built with **Express 5**, **TypeScript (strict)**, **MongoDB/Mongoose**, **Zod**, **argon2id**, **Resend**, **Cloudinary signed uploads**, and **Server-Sent Events (SSE)** for deployment on **Render**.

---

## Architecture

```text
src/
  config/       env.ts (Zod-validated), db.ts (sanitizeFilter + strictQuery), session.ts
  middleware/   auth, requireRole, validate, errorHandler, originCheck, rateLimit, requestTimeout
  modules/
    health/     GET /healthz, GET /readyz
    auth/       login, logout, me, password change/reset, owner staff management
    audit/      immutable auditLogs writer
    stores/     store profile, licences, settings, 5-day stale-stock flag
    pharmacists/ active pharmacist & photo consent gating
    media/      Cloudinary signed direct upload & asset verification
    medicines/  catalog CRUD & cursor-paginated listing
    stock/      transactional stock ledger with Idempotency-Key & /stock/verify
    imports/    memory-only CSV/XLSX preview & chunked retry-safe commit
    public/     allow-listed public disclosure, medicine search & SSE stream
  realtime/     eventBus.ts (in-memory v1), sse.ts (per-IP cap + 25s heartbeat)
  scripts/      seed.ts, resetPassword.ts
  services/     email.service.ts (Resend)
  utils/        AppError, logger (Pino redacted), money, password, response, validation
```

---

## Prerequisites

- **Node.js 22 LTS**
- **MongoDB Atlas** (or local replica set for transactions)
- **Resend API key** (for password reset emails; suppressed automatically in local/test mode when unset)
- **Cloudinary credentials** (for signed direct pharmacist/medicine image uploads)

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Required in Prod | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development`, `test`, or `production` |
| `PORT` | No | Server port (default `5000`) |
| `MONGODB_URI` | Yes | MongoDB connection string (replica set / Atlas) |
| `SESSION_SECRET` | Yes | Session secret (min 32 characters) |
| `FRONTEND_URL` | Yes | Exact allowed web origin for CORS + CSRF `Origin` checks |
| `SITE_URL` | Yes | Base URL used to build password-reset links (never trusts `Host` header) |
| `TRUST_PROXY` | No | Proxy hop count for Render (default `1`) |
| `REQUEST_TIMEOUT_MS` | No | Non-SSE HTTP request timeout in ms (default `15000`) |
| `RESEND_API_KEY` | For email | Resend API key for forgot-password delivery |
| `EMAIL_FROM` | For email | Verified sender email address |
| `CLOUDINARY_CLOUD_NAME` | For media | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For media | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For media | Cloudinary API secret (never sent to clients) |

---

## Local Setup & Scripts

```powershell
cd backend
npm ci
Copy-Item .env.example .env

# Development server
npm run dev

# Verification checks
npm run lint
npm run typecheck
npm run build
npm test
npm run test:coverage
```

### Seed Initial Store & Owner Account

```powershell
$env:SEED_OWNER_EMAIL="owner@yourpharmacy.in"
$env:SEED_STORE_SLUG="your-pharmacy-slug"
$env:SEED_STORE_NAME="Your Pharmacy Name"
npm run seed
```

If `SEED_OWNER_PASSWORD` is omitted, a one-time temporary password is printed once and `mustChangePassword` is set to `true`.

### Owner Password Reset Fallback CLI

```powershell
npm run reset-password -- owner@yourpharmacy.in
```

---

## API Overview (Prefix: `/api/v1`)

### Health
- `GET /healthz` (and `/healthz`) — process liveness
- `GET /readyz` (and `/readyz`) — MongoDB ping readiness

### Public (no login)
- `GET /public/stores/:slug` — allow-listed licence, premises & pharmacist disclosure (`photo` hidden unless `photoConsentAt` is set)
- `GET /public/stores/:slug/medicines?q=&cursor=&limit=` — escaped prefix search, cursor pagination (`quantity` only if `settings.showQuantity === true`; `ptrPaise`/`ptcPaise` only if `type === "hospital"`)
- `GET /public/stores/:slug/stream` — SSE stream (`stock.changed`, `stock.refresh`, 25s heartbeats)

### Admin (session cookie + exact `Origin` on writes)
- `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password`
- `POST /auth/forgot-password`, `POST /auth/reset-password`
- `GET /users`, `POST /users`, `PATCH /users/:id`, `POST /users/:id/reset-password` *(owner only)*
- `GET /store`, `PATCH /store` *(owner only for mutations)*
- `PUT /pharmacist` *(owner only)*
- `POST /media/signature` *(owner only)*
- `GET /medicines`, `POST /medicines` *(owner)*, `PATCH /medicines/:id` *(owner, metadata only)*
- `POST /medicines/:id/stock` *(requires `Idempotency-Key` header)*, `GET /medicines/:id/movements`, `POST /stock/verify`
- `POST /imports` *(owner, multipart `file`, `.csv`/`.xlsx`, max 5 MB / 20k rows)*, `GET /imports/:id`, `POST /imports/:id/commit` *(owner)*

---

## Render Deployment

- **Root Directory**: `backend`
- **Build Command**: `npm ci && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/readyz`
- Set all required environment variables from the table above.
- Restrict MongoDB Atlas Network Access to Render's outbound IP ranges (never `0.0.0.0/0`).

---

## Security & Testing Checklist

- Strict Zod validation rejecting unknown keys & HTML tags
- Mongoose `sanitizeFilter` + `strictQuery` + `mongoose.trusted()` for intentional operators
- `argon2id` password hashes, 12+ char minimum, common-password rejection
- Session cookies: `httpOnly`, `secure` (prod), `sameSite=lax`, 30-min idle / 12-hr absolute expiry, session regeneration on login
- Exact `Origin` CSRF guard on state-changing requests
- Store scoping enforced from session `storeId` on every query
- Unit, integration, security, concurrency, and full E2E API workflow tests run on an in-memory MongoDB replica set
