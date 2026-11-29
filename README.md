# deplo.ai

> **Mobile Control Center for Developers** — Inspect deployments, database-backed website checks and incidents, in-app alerts, and build logs directly from your phone. The app does not run uptime polling or deliver push notifications.

---

## 1. Project Overview

Modern software teams rely on cloud deployment providers (such as Vercel, GitHub Actions, AWS, and Cloudflare) to ship code continuously. However, when a deployment fails or a service experiences downtime while you are away from your desk, finding out and responding quickly is difficult.

**deplo.ai** bridges this gap by providing an intuitive mobile control center that empowers developers to:

- 📊 **Monitor website deployments** in real-time across providers.
- ⏱️ **Review stored website checks** and incident history from the monitoring API.
- 📜 **View deployment history** and browse live build/runtime logs.
- 🔄 **Retry failed deployments** with a single tap.
- 🔔 **View in-app alerts** for stored deployment and monitoring events.
- 📈 **View deployment analytics** and performance metrics.

---

## 2. Technology Stack

### Mobile Client (`apps/mobile`)

- **React Native** `0.88.1` / **React** `19.3.0`
- **Expo SDK** `58.0.26`
- **Expo Router** `5.1.3` (File-based navigation)
- **TypeScript** (Strict mode)
- **ESLint 9** & **Prettier**

### Backend API (`apps/api`)

- **Node.js** `>= 18.0.0`
- **Express.js** `4.21.2`
- **TypeScript** `5.8.3` (CommonJS target ES2022)
- **tsx** (TypeScript execute and live watch)
- **CORS** & **dotenv**
- Layered structure: config, controllers, middleware, routes, services, utils, validators

### Database & ORM

- **PostgreSQL** `18`
- **Prisma ORM** `6.19.3`

---

## 3. Repository Structure

```text
deplo-ai/
├── README.md                 # Project root documentation
├── package.json              # Monorepo convenience scripts (zero extra tooling)
├── .gitignore                # Comprehensive root Git ignore rules
├── .prettierrc               # Shared code formatting configuration
│
├── apps/
│   ├── api/                  # Express + TypeScript backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma # Prisma database schema
│   │   │   └── migrations/   # Versioned SQL migrations
│   │   ├── src/
│   │   │   ├── app.ts        # Express app factory & middleware wiring
│   │   │   ├── server.ts     # HTTP server bootstrap & graceful shutdown
│   │   │   ├── config/       # Validated env, Prisma client, DB lifecycle
│   │   │   ├── controllers/  # Request handlers (e.g. health.controller.ts)
│   │   │   ├── middleware/   # Security headers, 404, error handling
│   │   │   ├── repositories/ # Reserved data-access layer
│   │   │   ├── routes/       # Express routers (/api and /api/v1)
│   │   │   ├── services/     # Reusable services (database health check)
│   │   │   ├── types/        # Shared API types
│   │   │   ├── utils/        # ApiError, responses, safe logging
│   │   │   └── validators/   # Request validation helpers
│   │   ├── README.md         # Backend architecture & API documentation
│   │   ├── .env.example      # Backend environment template
│   │   ├── package.json      # API dependencies & scripts
│   │   └── tsconfig.json     # Node.js TypeScript compiler configuration
│   │
│   └── mobile/               # React Native / Expo mobile app
│       ├── app/              # Expo Router file-based screens
│       │   ├── _layout.tsx   # Root navigation layout
│       │   └── index.tsx     # Home screen ("/")
│       ├── assets/           # App icons, splash screens, and images
│       ├── constants/        # Brand colors and design tokens
│       ├── types/            # Shared TypeScript interface definitions
│       ├── utils/            # Client utility functions
│       ├── .env.example      # Mobile environment template
│       ├── app.json          # Expo application configuration
│       ├── package.json      # Mobile dependencies & scripts
│       ├── tsconfig.json     # Expo TypeScript compiler configuration
│       └── eslint.config.js  # ESLint flat configuration
│
└── docs/
    ├── architecture.md       # System architecture and security boundaries
    └── environment-setup.md  # Detailed environment and networking setup guide
```

---

## 4. Prerequisites

- **Node.js**: `v18.0.0` or higher (verified on Node v25)
- **npm**: `v9.0.0` or higher
- **PostgreSQL**: `v14` or higher (verified on PostgreSQL 18)
- **Mobile Development**:
  - [Expo Go](https://expo.dev/go) app on physical iOS/Android device, **OR**
  - **Xcode** (iOS Simulator, macOS only), **OR**
  - **Android Studio** (Android Emulator)

---

## 5. Installation & Setup

Clone the repository and install dependencies for each application:

```bash
# 1. Install Backend dependencies
cd apps/api
npm install

# 2. Install Mobile dependencies
cd ../mobile
npm install

# 3. Return to root
cd ../..
```

---

## 6. Environment Configuration

### Backend (`apps/api/.env`)

Create a local `.env` file from the template:

```bash
cp apps/api/.env.example apps/api/.env
```

Configure your local PostgreSQL connection and port:

```env
API_PORT=5001
NODE_ENV=development
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/deplo_ai?schema=public"
CORS_ORIGIN=http://localhost:3000,http://localhost:19006
MONITORING_INGEST_SECRET="replace-with-a-long-random-shared-secret"
```

`CORS_ORIGIN` is optional in development (localhost defaults apply) but required in production. Wildcards are never accepted in production. Future auth/OAuth variables are reserved but not required; see [apps/api/README.md](apps/api/README.md) and [docs/environment-setup.md](docs/environment-setup.md).

_(Note for macOS: Port 5000 is used by macOS AirPlay Receiver; use 5001 or disable AirPlay Receiver)._

### Mobile (`apps/mobile/.env`)

Create a local `.env` file from the template:

```bash
cp apps/mobile/.env.example apps/mobile/.env
```

Configure `EXPO_PUBLIC_API_URL` based on your testing environment:

- **iOS Simulator**: `http://localhost:5001/api`
- **Android Emulator**: `http://10.0.2.2:5001/api`
- **Physical Device (Expo Go)**: `http://<YOUR_LAN_IP>:5001/api`

See [docs/environment-setup.md](file:///Users/siddhitripathi/Desktop/ISD-1/deplo.ai/deplo-ai/docs/environment-setup.md) for full networking instructions.

---

## 7. Database Initialization

1. Ensure PostgreSQL is running.
2. Create the `deplo_ai` database if it does not exist:
   ```bash
   createdb -h localhost -p 5432 -U postgres deplo_ai
   ```
3. Validate, generate the Prisma Client, check migration status, and apply migrations:
   ```bash
   npm run prisma:validate
   npm run prisma:generate
   npm run prisma:migrate:status
   npm run prisma:migrate
   ```

Never run `prisma migrate reset` or drop existing tables during normal setup.

---

## 8. Starting the Applications

You can start each application from its directory, or use the convenient root commands:

### Backend API

```bash
# From project root:
npm run dev:api

# Or from apps/api:
cd apps/api && npm run dev
```

The server will start at `http://localhost:5001`. Test both health endpoints:

```bash
curl http://localhost:5001/api/health
# Legacy mobile-compatible response:
# {"success":true,"message":"deplo.ai API is running","database":"connected","data":{...}}

curl http://localhost:5001/api/v1/health
# Versioned response:
# {"success":true,"message":"deplo.ai API is available","data":{"api":"available","environment":"development","database":"connected","timestamp":"..."}}
```

See [apps/api/README.md](apps/api/README.md) for the backend architecture, schema overview, response conventions, and full command list.

### Mobile Application

```bash
# From project root:
npm run dev:mobile

# Or from apps/mobile:
cd apps/mobile && npm start
```

From the interactive Expo terminal:

- Press **`i`** to open the iOS Simulator.
- Press **`a`** to open the Android Emulator.
- Press **`w`** to open in a web browser.
- Scan the QR code with the **Expo Go** app on your phone.

---

## 9. Available Scripts

| Script                     | Purpose                                            | Scope |
| -------------------------- | -------------------------------------------------- | ----- |
| `npm run dev:api`          | Starts backend API with hot reloader (`tsx watch`) | Root  |
| `npm run dev:mobile`       | Starts Expo development server for mobile          | Root  |
| `npm run build:api`        | Compiles backend TypeScript to `dist/`             | Root  |
| `npm run typecheck`        | Runs TypeScript type checking on both apps         | Root  |
| `npm run typecheck:api`    | Type checks backend (`tsc --noEmit`)               | Root  |
| `npm run typecheck:mobile` | Type checks mobile app (`tsc --noEmit`)            | Root  |
| `npm run lint:mobile`      | Runs ESLint 9 checks on mobile code                | Root  |
| `npm run format`           | Formats all code with Prettier                     | Root  |
| `npm run prisma:migrate`   | Runs database migrations                           | Root  |
| `npm run prisma:studio`    | Opens Prisma Studio visual database GUI            | Root  |

---

## 10.1 Monitoring, Alerts, and Notification Preferences

All resources below are database-backed and require `Authorization: Bearer <accessToken>`. Ownership comes from the token, never from request bodies. List endpoints are paginated with `page` and `limit`.

| Method  | Endpoint                                              | Purpose |
| ------- | ----------------------------------------------------- | ------- |
| `POST`  | `/api/v1/projects/:projectId/monitoring`              | Register a monitored website |
| `GET`   | `/api/v1/monitoring/websites`                         | List owned websites |
| `GET`   | `/api/v1/monitoring/websites/:websiteId`              | Website detail with latest stored check |
| `PATCH` | `/api/v1/monitoring/websites/:websiteId`              | Update name, URL, enabled state, interval |
| `DELETE`| `/api/v1/monitoring/websites/:websiteId`              | Delete website and related history |
| `GET`   | `/api/v1/monitoring/websites/:websiteId/checks`       | Stored check history |
| `GET`   | `/api/v1/monitoring/websites/:websiteId/incidents`    | Incident history |
| `POST`  | `/api/v1/monitoring/internal/checks`                  | Internal-only check recorder (`x-ingest-secret`) |
| `GET`   | `/api/v1/alerts`                                      | Paginated in-app alerts |
| `GET`   | `/api/v1/alerts/unread-count`                         | Real unread count |
| `PATCH` | `/api/v1/alerts/:alertId/read`                        | Mark one alert read |
| `PATCH` | `/api/v1/alerts/read-all`                             | Mark all alerts read |
| `GET`   | `/api/v1/notification-preferences`                    | Load preferences |
| `PATCH` | `/api/v1/notification-preferences`                    | Save preferences |

Example registration and check ingestion:

```bash
curl -X POST http://localhost:5001/api/v1/projects/PROJECT_ID/monitoring \
  -H "Authorization: Bearer ACCESS_TOKEN" -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","displayName":"Example","checkIntervalSeconds":300}'

curl -X POST http://localhost:5001/api/v1/monitoring/internal/checks \
  -H "Authorization: Bearer INTERNAL_ACCESS_TOKEN" \
  -H "x-ingest-secret: YOUR_LONG_SHARED_SECRET" -H "Content-Type: application/json" \
  -d '{"websiteId":"WEBSITE_ID","status":"down","statusCode":503,"responseTimeMs":1200,"errorMessage":"service unavailable"}'
```

A new website starts `status: "unknown"` with `latestCheck: null`, `uptimePercentage: null`, and no incidents. A stored `down` check opens one `open` incident; repeated failures update that incident instead of duplicating it. A stored `up` check resolves open incidents with `resolvedAt` and `durationSeconds`. Alerts are generated only from stored events, respect preferences, and deduplicate within 15 minutes. See [apps/api/README.md](apps/api/README.md) for full request/response examples and field details.

**Limitations:** the app does **not** schedule or perform uptime polling, call provider APIs, register webhooks, or deliver push notifications. `pushEnabled` controls in-app alert generation only. The ingestion endpoint is protected by a shared secret and is disabled (404) unless `MONITORING_INGEST_SECRET` is at least 16 characters.

---

## 10. Development Status

| Feature / Phase                         | Implementation Status                                                |
| --------------------------------------- | -------------------------------------------------------------------- |
| **Phase 1, Part 1: Mobile App Setup**   | ✅ Completed (Expo SDK 58, Expo Router, TypeScript)                  |
| **Phase 1, Part 2: Backend Setup**      | ✅ Completed (Node.js, Express, TypeScript, Error Handling)          |
| **Phase 1, Part 3: Database & Prisma**  | ✅ Completed (PostgreSQL, Prisma 6, User Model, Migrations)          |
| **Phase 1, Part 4: Architecture & Env** | ✅ Completed (Root config, Env validation, Docs, Security)           |
| **Phase 3, Prompt 1: Database & APIs**  | ✅ Completed (Prisma schema, migrations, health endpoints)           |
| **Authentication (JWT / Session)**      | ✅ Completed (bcrypt, JWT rotation, SecureStore, protected routes)   |
| **Project & Deployment APIs**           | ✅ Completed (authenticated, user-scoped CRUD/history/log ingestion) |
| **Mobile Project/Deployment Screens**   | ✅ Completed (real API lists, details, logs, deletion confirmation)  |
| **Monitoring/Incident APIs**            | ✅ Completed (authenticated, user-scoped, secret-protected ingestion) |
| **Mobile Monitoring Screens**           | ✅ Completed (real API list, detail, checks, incidents, config)      |
| **In-App Alerts & Preferences**         | ✅ Completed (authenticated API-backed list, read state, prefs)      |
| **GitHub / Vercel OAuth**               | ⏳ Pending (future phase)                                            |
| **Provider Deployment Triggering**      | ⏳ Pending (future provider integration; ingestion endpoints only)   |
| **Automatic Uptime Polling / Workers**  | ⏳ Pending (no scheduler or outbound health checks in this phase)    |
| **Push Notification Delivery**          | ⏳ Pending (in-app alerts only; no APNs/FCM/device tokens)           |
| **Analytics & Metrics**                 | ⏳ Pending (Phase 5)                                                 |
