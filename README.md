# DistriFlow — Dealer & Distributor Management Portal

A full-stack B2B distribution management platform built with **React + TypeScript (Vite, Tailwind CSS v4)** and **Node.js + Express + TypeScript (Sequelize, MySQL 8, Redis)**. Supports role-based partner onboarding (`admin`, `distributor`, `dealer`), SKU inventory & document management, ACID-transactional purchase orders with automatic stock locking/restoration, HTTP-only JWT refresh token rotation, and executive analytics.

## Architecture

```mermaid
flowchart LR
    User["Browser (Admin / Distributor / Dealer)"]
    FE["Frontend (React 19 + TypeScript + Vite)"]
    API["Backend API (Express + TypeScript)"]
    Auth["JWT Access + HTTP-Only Refresh Rotation"]
    DB[("MySQL 8 / TiDB Cloud / Aiven")]
    Cache[("Redis 7 / Upstash TLS (optional)")]
    Store[("Local Disk / Uploads Volume")]

    User --> FE
    FE -->|"REST JSON + Cookies"| API
    API --> Auth
    API --> DB
    API --> Cache
    API --> Store
```

## Key Features

- **RBAC & Partner Onboarding:** Dealers/distributors register into a `pending` queue; admins approve or reject accounts before login is permitted.
- **Session Security:** Short-lived JWT access tokens + rotating HTTP-only refresh tokens persisted as SHA-256 hashes in MySQL (with reuse detection that revokes active sessions).
- **Transactional Order Engine:** Server-side pricing calculation, row-level `FOR UPDATE` inventory locks inside Sequelize transactions, controlled status transitions (`pending → approved → shipped → delivered`), and automatic stock restoration on cancellation.
- **Inventory & Spec Documents:** Searchable SKU catalog with category & low-stock filters, reorder thresholds, and product document uploads/downloads/deletes (MIME-allowlisted and size-capped).
- **Executive Analytics Dashboard:** KPI summary cards, 6-month continuous revenue trend chart, order status donut chart, top-selling SKUs, and low-stock alerts (cached in Redis when configured).
- **Production Readiness:** Zod validation on env/body/query/params, Helmet security headers, rate limiting, `pino` structured JSON logging, centralized error handling, Swagger UI at `/api-docs`, and active dependency health checks at `/api/health`.
- **Recruiter-Friendly UX:** Dark/light theme toggle, loading skeletons, toast notifications, and **1-click Demo Login** buttons for all three roles.

## Demo Credentials

After running `npm run seed` in `backend/`:

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@distriflow.io` | `Password123!` | Full portal + partner approvals + analytics |
| **Distributor** | `distributor@distriflow.io` | `Password123!` | Inventory CRUD, document uploads, order fulfillment |
| **Dealer** | `dealer@distriflow.io` | `Password123!` | Browse catalog, place orders, track own orders |
| **Dealer (2nd)** | `dealer2@distriflow.io` | `Password123!` | Approved dealer with seeded order history |
| **Pending Dealer** | `pending.dealer@distriflow.io` | `Password123!` | Blocked until approved by Admin |

## Tech Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router v7, Axios (with queued JWT refresh interceptor), Recharts, Lucide React
- **Backend:** Node.js 22, Express 4, TypeScript (strict), Sequelize 6, `mysql2`, `ioredis`, Zod, Pino, Helmet, `express-rate-limit`, Multer, Swagger UI (`swagger-jsdoc`)
- **Infra & CI:** Docker Compose (MySQL 8 + Redis 7 + API), GitHub Actions (lint + typecheck + build for both apps)

## Repository Layout

```text
.
├── backend/                  # Express + TypeScript layered API
│   └── src/
│       ├── config/           # env (Zod), db (MySQL SSL), redis (TLS), logger, swagger
│       ├── models/           # User, RefreshToken, Inventory, Order, OrderItem, DocumentRecord
│       ├── repositories/     # Sequelize data-access layer
│       ├── services/         # Business logic & transactions
│       ├── controllers/      # HTTP request/response handlers
│       ├── routes/           # Versioned route modules + OpenAPI JSDoc
│       ├── middlewares/      # auth, validate, upload, error, request-logger
│       ├── validators/       # Zod request schemas
│       ├── utils/            # AppError, asyncHandler, JWT helpers, pagination
│       └── scripts/seed.ts   # Idempotent demo data seeder
├── frontend/                 # React 19 + TypeScript + Vite SPA
├── docker-compose.yml        # Local MySQL 8 + Redis 7 + backend
└── .github/workflows/ci.yml  # CI pipeline
```

## API Endpoints

Interactive OpenAPI documentation is served at **`http://localhost:4000/api-docs`**.

| Group | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | Actively pings MySQL & Redis; returns `{ status, db, redis, uptime }` |
| Auth | `POST /api/auth/signup` | Public | Submit partner onboarding request (`pending`) |
| Auth | `POST /api/auth/login` | Public | Sign in; returns access token + sets HTTP-only refresh cookie |
| Auth | `POST /api/auth/refresh` | Cookie | Rotate refresh token & issue new access token |
| Auth | `POST /api/auth/logout` | Cookie | Revoke refresh token & clear cookie |
| Auth | `GET /api/auth/me` | Auth | Current user profile |
| Users | `GET /api/users` | Admin | List/filter users with pagination |
| Users | `GET /api/users/pending` | Admin | Pending onboarding queue |
| Users | `PATCH /api/users/:id/approve` | Admin | Approve pending partner |
| Users | `PATCH /api/users/:id/status` | Admin | Set status (`pending` / `approved` / `rejected`) |
| Users | `DELETE /api/users/:id` | Admin | Delete partner account |
| Inventory | `GET /api/inventory` | Auth | Paginated SKUs with `search`, `category`, `lowStock` filters |
| Inventory | `GET /api/inventory/categories` | Auth | Distinct SKU categories |
| Inventory | `POST /api/inventory` | Admin / Dist. | Create SKU |
| Inventory | `PUT /api/inventory/:id` | Admin / Dist. | Update SKU |
| Inventory | `DELETE /api/inventory/:id` | Admin / Dist. | Delete SKU |
| Orders | `GET /api/orders` | Auth | Paginated orders (dealers scoped to own orders) |
| Orders | `POST /api/orders` | Auth | Atomic multi-line order creation + stock lock |
| Orders | `PATCH /api/orders/:id/status` | Auth (RBAC) | Workflow transition (`cancelled` restores stock) |
| Orders | `PATCH /api/orders/:id/cancel` | Auth (RBAC) | Cancel order and restore stock |
| Documents | `GET /api/documents/product/:id` | Auth | List documents attached to SKU |
| Documents | `POST /api/documents` | Admin / Dist. | Upload document (`multipart/form-data`) |
| Documents | `GET /api/documents/:id/download` | Auth | Download file |
| Documents | `DELETE /api/documents/:id` | Admin / Dist. | Delete document record and file |
| Dashboard | `GET /api/dashboard/stats` | Auth | KPIs, 6-month sales, order mix, top SKUs, low-stock alerts |

## Local Setup

### 1. Start Databases with Docker Compose

```bash
docker compose up -d mysql redis
```

### 2. Configure & Run Backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed          # Safe to re-run (idempotent)
npm run dev           # http://localhost:4000 (Swagger at /api-docs)
```

### 3. Configure & Run Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev           # http://localhost:5173
```

### 4. Production Build & Verification

```bash
cd backend && npm run lint && npm run typecheck && npm run build
cd ../frontend && npm run lint && npm run typecheck && npm run build
```

## Cloud Hosting Environment Variables

| Variable | Purpose | Cloud Tier Example |
| :--- | :--- | :--- |
| `MYSQL_URL` | Full MySQL connection string (overrides `DB_*`) | TiDB Cloud Serverless / Aiven MySQL (`mysql://user:pass@host:4000/db?ssl-mode=REQUIRED`) |
| `DB_SSL` | Enable TLS when using discrete `DB_*` variables | `true` for managed cloud MySQL |
| `DB_SSL_REJECT_UNAUTHORIZED` | Verify server certificate | `true` (default) |
| `REDIS_URL` | Optional cache URL (`rediss://` auto-enables TLS) | Upstash Redis free tier (omit to disable caching) |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `https://distriflow.vercel.app` |
| `COOKIE_SECURE` | Send refresh cookie over HTTPS only | `true` in production |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Strong 32+ char secrets | Generated per environment |
| `VITE_API_URL` | Frontend API base URL | `https://api.distriflow.onrender.com/api` |
