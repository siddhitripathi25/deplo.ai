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

## Development Status (Phase 1)

| Area | Component | Status | Notes |
|---|---|---|---|
| **Mobile** | Expo / React Native App | ✅ Complete | Expo SDK 58, Expo Router, TypeScript strict mode |
| **Mobile** | UI Dashboard | ⏳ Pending | Scheduled for future phase |
| **Backend** | Express Server | ✅ Complete | Modular architecture, TypeScript, Error handling |
| **Backend** | Health Check API | ✅ Complete | Returns HTTP 200 and live DB status |
| **Database**| PostgreSQL & Prisma | ✅ Complete | PostgreSQL configured, `User` model, Initial migration applied |
| **Config**  | Environment & Scripts | ✅ Complete | Validated env modules, root scripts, gitignore |
| **Auth**    | Authentication / JWT | ⏳ Not Implemented | Reserved for Phase 2 |
| **Provider**| GitHub / Vercel OAuth | ⏳ Not Implemented | Reserved for future phases |
| **Monitor** | Uptime & Log Streaming | ⏳ Not Implemented | Reserved for future phases |
