# Pharmacy Disclosure Website — 3-Part Backend Implementation Plan

A step-wise backend implementation plan based on the **Pharmacy Disclosure Website: Backend Specification** (UP FSDA October 2026 mandate).

## Confirmed Project Decisions
- **Email Provider**: Resend (with a safe no-op/console transport in development and test)
- **Default Store Type**: `retail` with `settings.showQuantity = false` (configurable per store via `PATCH /api/v1/store`)
- **Import Format**: Fresh standard CSV/XLSX column-mapping adapter (`sku`, `brandName`, `genericName`, `manufacturer`, `strength`, `form`, `packSize`, `quantity`, `ptr`, `ptc`)
- **Architecture**: Express 5 + strict TypeScript + MongoDB/Mongoose modular monolith (`routes -> controller -> service -> model`) on Render, tested with Vitest + Supertest + in-memory MongoDB replica set

---

## Part 1: Core Foundation, Auth & Store Compliance Disclosure (Phases 1–3)

### Phase 1 — Skeleton, Env Validation, DB, Errors, Logging & Health ✅ *(Completed)*
- **Dependencies & Tooling**: Express 5, Mongoose 8, Zod, Pino, Helmet, CORS, `express-rate-limit`, Vitest, Supertest, `mongodb-memory-server`, ESLint, strict `tsconfig.json`.
- **Config & DB**:
  - `src/config/env.ts` — Zod startup validation (`MONGODB_URI`, `SESSION_SECRET`, `FRONTEND_URL`, `SITE_URL`, `RESEND_API_KEY`, Cloudinary keys).
  - `src/config/db.ts` — `sanitizeFilter: true`, `strictQuery: true`, `connectDb`, `disconnectDb`, `pingDb`.
- **Core Middleware & Utilities**:
  - `src/utils/logger.ts` — Pino structured logger with sensitive field redaction and `x-request-id`.
  - `src/utils/AppError.ts` & `src/utils/response.ts` — `{ data, meta }` and `{ error: { code, message, details } }`.
  - `src/middleware/originCheck.ts` — Strict `Origin` check on `POST`/`PUT`/`PATCH`/`DELETE`.
  - `src/middleware/validate.ts`, `errorHandler.ts`, `rateLimit.ts`, `requestTimeout.ts`.
- **Health & Shutdown**:
  - `GET /api/v1/healthz` & `GET /api/v1/readyz` (plus root probes) and graceful `SIGTERM`/`SIGINT` shutdown.
- **Done criteria**: Typecheck, lint, build, unit/security/integration tests pass.

### Phase 2 — Auth, RBAC, Staff Management, Password Reset & Audit ✅ *(Completed)*
- **Collections**:
  - `users` (`storeId`, `email` unique lowercase, `passwordHash` via `argon2id`, `name`, `role: "owner" | "staff"`, `active`, `mustChangePassword`)
  - `passwordResets` (`userId`, `tokenHash` unique, `usedAt`, `expiresAt` 15-min TTL)
  - `auditLogs` (`storeId`, `userId`, `action`, `entity`, `entityId`, `changes`, `ip`, `createdAt`)
- **Session & Security**:
  - `express-session` + `connect-mongo` (`httpOnly`, `secure` in prod, `sameSite: "lax"`, 30-min idle / 12-hr absolute, regenerate ID on login).
  - Auth middleware verifying `active === true`, `mustChangePassword` gate (only `change-password`, `me`, `logout` allowed), IP + account rate limiting, 12+ char password policy, `Cache-Control: no-store` on admin routes.
- **Endpoints (`/api/v1`)**:
  - `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password`
  - `POST /auth/forgot-password` (via Resend, uniform response), `POST /auth/reset-password` (destroys all user sessions)
  - Owner-only: `GET /users`, `POST /users` (staff only, session `storeId`, one-time temp password), `PATCH /users/:id` (deactivating destroys sessions), `POST /users/:id/reset-password`
- **Scripts**: Seed script for initial retail store + owner; `npm run reset-password -- <email>` owner fallback.
- **Done criteria**: Wrong passwords rejected, staff blocked from owner routes, `mustChangePassword` enforced, reset-token expiry/reuse and deactivation tests pass.

### Phase 3 — Store Profile, Pharmacist, Signed Media Upload & Public Disclosure ✅ *(Completed)*
- **Collections**:
  - `stores` (`slug` unique, `name`, `type`, `licences[]`, `licenceHolder`, `address`, `phone`, `websiteUrl`, `settings: { showQuantity: false }`, `stockVerifiedAt`)
  - `pharmacists` (`storeId`, `name`, `registrationNumber`, `photo: { publicId, version }`, `photoConsentAt`, `active`)
- **Admin Endpoints**:
  - `GET /store` (includes `staleStock` flag when `stockVerifiedAt` > 5 days old) & `PATCH /store` (owner-only, explicit writable fields)
  - `PUT /pharmacist` (owner-only; records `photoConsentAt`)
  - `POST /media/signature` (Cloudinary signed direct upload; restricts folder, format `jpg/png/webp`, and size)
- **Public Disclosure Endpoint**:
  - `GET /api/v1/public/stores/:slug` using `.lean()`, explicit field allow-list, `photo` only if `photoConsentAt` is set, and short cache headers.
- **Done criteria**: Public API exposes only permitted fields; cross-store isolation and role tests pass.

---

## Part 2: Inventory, Atomic Stock Ledger & Bulk CSV/XLSX Imports (Phases 4–5)

### Phase 4 — Medicines Catalog & Transactional Stock Ledger ✅ *(Completed)*
- **Collections**:
  - `medicines` (`storeId`, `sku`, `brandName`, `genericName`, `manufacturer`, `strength`, `form`, `packSize`, `searchName`, `searchGeneric`, `quantity >= 0`, `ptrPaise?`, `ptcPaise?`, `image?`, `active`)
  - `stockMovements` (append-only: `storeId`, `medicineId`, `type: "set" | "adjust" | "import"`, `before`, `after`, `delta`, `reason?`, `userId`, `importId?`, `idempotencyKey?`)
- **Admin Endpoints**:
  - `GET /medicines` (cursor pagination, default limit 20, max 100), `POST /medicines`, `PATCH /medicines/:id` (details only, never `quantity`)
  - `POST /medicines/:id/stock` (`Idempotency-Key` header, Mongoose transaction with `quantity: { $gte: n }` guard, updates `stores.stockVerifiedAt`, replays first response on duplicate key)
  - `POST /stock/verify` (updates `stores.stockVerifiedAt` + audit log)
  - `GET /medicines/:id/movements`
- **Public Search Endpoint**:
  - `GET /api/v1/public/stores/:slug/medicines?q=&cursor=&limit=` (escaped anchored prefix search on `searchName`/`searchGeneric`, max 60 chars, `quantity` only when `showQuantity` is true, `ptrPaise`/`ptcPaise` only when `type === "hospital"`).
- **Done criteria**: Parallel decrement concurrency tests never drop below 0; idempotency and operator/regex injection tests pass.

### Phase 5 — Bulk CSV/XLSX Import Preview & Retry-Safe Commit ✅ *(Completed)*
- **Collections**:
  - `imports` (`storeId`, `userId`, `fileName`, `fileHash`, `mode: "partial" | "snapshot"`, `status: "preview" | "applying" | "done" | "failed"`, `counts`)
  - `importRows` (`importId`, `storeId`, `rowNumber`, `data`, `errors[]`, `applied`, `expiresAt` 30-day TTL)
- **Pipeline**:
  - `multer` memory upload (max 5 MB, max 20,000 rows, extension/content/macro checks, CSV/Excel formula guard).
  - Fresh isolated column-mapping adapter (`src/modules/imports/adapters/`) using `csv-parse` and `exceljs`.
  - `POST /imports` (parses, validates, sums duplicate SKUs in batch, saves `importRows`, returns preview without changing stock).
  - `GET /imports/:id` (inspect preview & errors).
  - `POST /imports/:id/commit` (atomic `preview -> applying`, chunks of 500 in Mongoose transactions, sets quantities, retry-safe; `snapshot` mode requires confirmation + zero invalid rows and zeroes missing medicines).
- **Done criteria**: Re-committing changes nothing, interrupted retries resume cleanly, malicious upload and snapshot tests pass.

---

## Part 3: Real-Time SSE, Security Hardening & Verification Suite (Phases 6–7)

### Phase 6 — Real-Time Live Updates (SSE) ✅ *(Completed)*
- **Event Bus & SSE (`src/realtime/eventBus.ts`, `src/realtime/sse.ts`)**:
  - In-memory `publish`/`subscribe` event bus.
  - `GET /api/v1/public/stores/:slug/stream` (per-IP connection cap, 25s heartbeat comment, clean teardown on `SIGTERM`).
  - Emits `stock.changed` (`{ medicineId, inStock, quantity? }` respecting `showQuantity`) after stock transaction commit, and single `stock.refresh` after bulk import commit.
- **Done criteria**: Admin stock change reaches connected SSE client with correct visibility rules.

### Phase 7 — Mandatory Security Pass, Full Test Coverage & Docs ✅ *(Completed)*
- **Security Audit (Section 13)**: Verify all injection, XSS, CSRF, RBAC, mass assignment, brute force, formula injection, upload, SSRF, and DoS protections.
- **Full Test Suite & CI (Section 14)**:
  - Unit, integration, security, concurrency, and E2E API tests (`login -> add staff -> forced password change -> update stock -> SSE event -> import`).
  - >= 80% service line coverage and 100% branch coverage on `auth` and `stock` rules, `npm audit` clean, and GitHub Actions CI workflow.
- **Documentation**: Complete `backend/README.md` with setup, scripts, env vars, and Render deployment guide.
