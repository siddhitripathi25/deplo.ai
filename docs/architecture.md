# deplo.ai — System Architecture

## Overview

**deplo.ai** is designed as a modular monorepo containing two decoupled applications:

1. **`apps/mobile`**: React Native mobile control center built with Expo, TypeScript, and Expo Router.
2. **`apps/api`**: Node.js REST API built with Express, TypeScript, and Prisma ORM backed by PostgreSQL.

---

## Architecture Diagram

```
┌────────────────────────────────────────────────────────┐
│                   deplo.ai Client                      │
│             React Native / Expo (apps/mobile)          │
│                                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Expo Router  │  │ Components   │  │ Hooks & Svcs │  │
│  │ (app/)       │  │ (components/)│  │ (services/)  │  │
│  └──────┬───────┘  └──────────────┘  └──────┬───────┘  │
└─────────┼───────────────────────────────────┼──────────┘
          │                                   │ HTTP/JSON
          │ EXPO_PUBLIC_API_URL               │ (REST API)
          ▼                                   ▼
┌────────────────────────────────────────────────────────┐
│                   deplo.ai API                         │
│             Node.js / Express (apps/api)               │
│                                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Express App  │──▶ Controllers  │──▶ Prisma Client│  │
│  │ (app.ts)     │  │ (controllers)│  │ (prisma.ts)  │  │
│  └──────┬───────┘  └──────────────┘  └──────┬───────┘  │
│         │                                   │          │
│  ┌──────▼───────┐                           │          │
│  │ Middlewares  │                           │          │
│  │ (404, Error) │                           │          │
│  └──────────────┘                           │          │
└─────────────────────────────────────────────┼──────────┘
                                              │ SQL
                                              ▼
                                 ┌────────────────────────┐
                                 │       PostgreSQL       │
                                 │     Database (db)      │
                                 │     (deplo_ai)         │
                                 └────────────────────────┘
```

---

## Security Boundaries & Decoupling

1. **Frontend Isolation**:
   - `apps/mobile` has zero direct access to PostgreSQL or database credentials.
   - All data fetching will flow through authenticated HTTP requests to `apps/api`.
   - No private keys or OAuth secrets are bundled into mobile assets.

2. **Backend Protection**:
   - `apps/api` operates as the sole authority for database access, business logic, and third-party integrations (GitHub, Vercel).
   - Sensitive environment variables (`DATABASE_URL`, `JWT_SECRET`, client secrets) remain on the server.
   - Centralized error middleware prevents raw stack traces or internal database errors from leaking to API clients.

3. **Prisma ORM Boundary**:
   - Database queries are parameterized by Prisma, preventing SQL injection vulnerabilities.
   - Migrations are versioned and committed inside `apps/api/prisma/migrations`.

---

## Backend Layers (Phase 3)

The API now follows a layered structure inside `apps/api/src`:

- `config/`: validated environment, Prisma singleton, database lifecycle.
- `routes/`: Express routers mounted at `/api` (legacy) and `/api/v1` (canonical).
- `controllers/`: thin HTTP handlers; async handlers are wrapped for central error forwarding.
- `services/`: reusable logic such as the Prisma-backed database health check.
- `middleware/`: security headers, 404 response, centralized JSON error handling.
- `validators/`: dependency-free request validation structure.
- `utils/`, `types/`, `repositories/`: shared helpers, response types, and a reserved data-access layer.

`app.ts` only constructs the Express application. `server.ts` initializes Prisma, starts the listener, and registers graceful shutdown. A temporary database outage is reported by health endpoints and logs without stopping the API process.

## Development Status (Phase 3 — Prompt 2)

| Area         | Component               | Status             | Notes                                                                                   |
| ------------ | ----------------------- | ------------------ | --------------------------------------------------------------------------------------- |
| **Mobile**   | Expo / React Native App | ✅ Complete        | Expo SDK 58, Expo Router, TypeScript strict mode                                        |
| **Mobile**   | UI Dashboard            | ✅ Complete        | Project/deployment/monitoring screens still use local mock data                         |
| **Mobile**   | Authentication Flow     | ✅ Complete        | Login/register, SecureStore tokens, protected routes, real Profile user, logout         |
| **Backend**  | Express Server          | ✅ Complete        | Layered architecture, body limits, CORS allow-list, security headers                    |
| **Backend**  | Health Check API        | ✅ Complete        | `GET /api/health` and `GET /api/v1/health`; DB outage reported safely                   |
| **Database** | PostgreSQL & Prisma     | ✅ Complete        | Full Phase 3 schema, indexes, enums, relationships, additive auth-session migration     |
| **Config**   | Environment & Scripts   | ✅ Complete        | Validated env, CORS, JWT secrets/expiry, production secret enforcement, root scripts    |
| **Auth**     | Authentication / JWT    | ✅ Complete        | bcrypt, JWT access/refresh, hashed rotating sessions, rate limits, protected middleware |
| **Provider** | GitHub / Vercel OAuth   | ⏳ Not Implemented | `ConnectedAccount` storage reserved; tokens require encryption later                    |
| **Monitor**  | Uptime & Log Streaming  | ⏳ Not Implemented | Database models exist; no workers or delivery services                                  |
| **CRUD**     | Project/Deployment APIs | ⏳ Not Implemented | Only health, auth, and current-user endpoints are exposed in this phase                 |
